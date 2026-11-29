import type { ErrorGroupSourceFileSchema } from '~core/data-types';
import { normalizeRepoFilePath } from '~core/lib';
import { lookupManifestRepositoryPath } from '~core/lib/runtime-replay/manifest-path-index';
import { logger } from '~core/logger';
import { InstrumentationManifests, ProjectIntegrations, SourceFiles } from '~db/services';
import { Github } from '~integrations/server';

export const emptyReplaySourceFile = (
	reason: string,
	extras: { release?: string | null; candidates?: string[] } = {},
): ErrorGroupSourceFileSchema => ({
	file: null,
	reason,
	release: extras.release ?? null,
	candidates: extras.candidates ?? [],
});

export const loadProjectReplaySourceFile = async (input: {
	projectId: string;
	organizationId: string;
	release: string;
	path: string;
	packageName?: string;
	contextId: string;
}): Promise<ErrorGroupSourceFileSchema> => {
	const requestedPath = normalizeRepoFilePath(input.path);
	if (!requestedPath || requestedPath.split('/').includes('..')) {
		return emptyReplaySourceFile('path_missing');
	}

	const release = input.release.trim();
	if (!release) return emptyReplaySourceFile('release_missing');

	let path = requestedPath;
	let github: Awaited<ReturnType<typeof ProjectIntegrations.getGithubWriteContext>> | undefined;

	const pathIndex = await InstrumentationManifests.findPathIndexByKey({
		projectId: input.projectId,
		release,
	});

	const manifestPath = lookupManifestRepositoryPath(pathIndex, {
		path: requestedPath,
		...(input.packageName ? { packageName: input.packageName } : {}),
	});

	if (manifestPath) {
		path = manifestPath;
	} else {
		github = await ProjectIntegrations.getGithubWriteContext(
			input.projectId,
			input.organizationId,
			input.contextId,
		);

		if (!github) return emptyReplaySourceFile('github_not_configured', { release });
		const client = Github.forInstallation(github.installationId);

		const resolution = await Github.resolveRepositorySource({
			source: {
				...(input.packageName ? { packageName: input.packageName } : {}),
				packageRelativePath: requestedPath,
			},
			sourceRoots: pathIndex?.sourceRoots,
			repoFullName: github.repoFullName,
			release,
			client,
		});

		if (!('path' in resolution)) {
			return emptyReplaySourceFile(`source_${resolution.reason}`, {
				release,
				candidates: resolution.candidates ?? [],
			});
		}

		path = resolution.path;
	}

	const cached = await SourceFiles.findByKey({
		projectId: input.projectId,
		release,
		path,
	});

	if (cached) {
		if (cached.content == null) {
			return emptyReplaySourceFile('cached_miss', { release, candidates: [path] });
		}

		return {
			file: {
				path: cached.path,
				release: cached.release,
				lines: cached.content.split('\n'),
			},
			reason: null,
			release: cached.release,
			candidates: [],
		};
	}

	github ??= await ProjectIntegrations.getGithubWriteContext(
		input.projectId,
		input.organizationId,
		input.contextId,
	);

	if (!github) {
		return emptyReplaySourceFile('github_not_configured', { release });
	}

	const client = Github.forInstallation(github.installationId);
	const fetched = await client.getFileAtRef(github.repoFullName, path, release);

	if ('error' in fetched) {
		if (fetched.error.code === 'not_found') {
			await SourceFiles.upsertMiss({
				organizationId: input.organizationId,
				projectId: input.projectId,
				release,
				path,
			});
			logger.info('Cached source file miss', input.contextId, {
				projectId: input.projectId,
				path,
				release,
				message: fetched.error.message,
			});
			return emptyReplaySourceFile('file_not_found', { release, candidates: [path] });
		}

		logger.warning('Transient GitHub error fetching source file', input.contextId, {
			projectId: input.projectId,
			path,
			release,
			message: fetched.error.message,
		});
		return emptyReplaySourceFile('github_transient_error', { release, candidates: [path] });
	}

	await SourceFiles.upsertHit({
		organizationId: input.organizationId,
		projectId: input.projectId,
		release,
		path,
		content: fetched.content,
	});

	return {
		file: {
			path,
			release,
			lines: fetched.content.split('\n'),
		},
		reason: null,
		release,
		candidates: [],
	};
};
