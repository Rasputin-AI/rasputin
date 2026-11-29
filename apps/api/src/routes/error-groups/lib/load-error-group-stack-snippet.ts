import { loadProjectCodeSnippet } from '@/lib/load-project-code-snippet';
import type { ErrorGroupStackSnippetSchema } from '~core/data-types';
import { normalizeRepoFilePath } from '~core/lib';
import { lookupManifestRepositoryPath } from '~core/lib/runtime-replay/manifest-path-index';
import { ErrorGroups, InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';

type LoadErrorGroupStackSnippetInput = {
	errorGroupId: string;
	organizationId: string;
	occurrenceId: string;
	frameIndex: number;
	contextId: string;
};

const empty = (reason: string): ErrorGroupStackSnippetSchema => ({
	snippet: null,
	reason,
});

export const loadErrorGroupStackSnippet = async (
	input: LoadErrorGroupStackSnippetInput,
): Promise<ErrorGroupStackSnippetSchema> => {
	const occurrence = await ErrorGroups.findOccurrenceForStackSnippet(
		input.occurrenceId,
		input.errorGroupId,
		input.organizationId,
	);

	if (!occurrence) {
		return empty('occurrence_not_found');
	}

	if (occurrence.resolution !== 'exact') {
		return empty('resolution_not_exact');
	}

	const frame = occurrence.stack_frames[input.frameIndex];
	if (!frame) {
		return empty('frame_index_out_of_range');
	}

	const targetLine = frame.lineno;
	if (targetLine == null) {
		return empty('lineno_missing');
	}

	let path = normalizeRepoFilePath(frame.source?.repositoryPath ?? frame.filename);
	if (!path) {
		return empty('path_missing');
	}

	const release = occurrence.release;
	let github: Awaited<ReturnType<typeof ProjectIntegrations.getGithubWriteContext>> | undefined;
	if (frame.source && !frame.source.repositoryPath) {
		const pathIndex = await InstrumentationManifests.findPathIndexByKey({
			projectId: occurrence.project_id,
			release,
		});

		const manifestPath = lookupManifestRepositoryPath(pathIndex, {
			path: frame.source.packageRelativePath,
			...(frame.source.packageName ? { packageName: frame.source.packageName } : {}),
		});

		if (manifestPath) {
			path = manifestPath;
		} else {
			github = await ProjectIntegrations.getGithubWriteContext(
				occurrence.project_id,
				input.organizationId,
				input.contextId,
			);

			if (!github) return empty('github_not_configured');
			const client = Github.forInstallation(github.installationId);

			const resolution = await Github.resolveRepositorySource({
				source: frame.source,
				sourceRoots: pathIndex?.sourceRoots,
				repoFullName: github.repoFullName,
				release,
				client,
			});

			if (!('path' in resolution)) return empty(`source_${resolution.reason}`);
			path = resolution.path;
		}
	}

	return loadProjectCodeSnippet({
		organizationId: occurrence.organization_id,
		projectId: occurrence.project_id,
		release,
		path,
		targetLine,
		contextId: input.contextId,
		github: github ?? undefined,
	});
};
