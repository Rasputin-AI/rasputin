import type { InstrumentationManifestContent } from '~core/data-types';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';

type PersistVerifiedManifestDeltaInput = {
	organizationId: string;
	projectId: string;
	release: string;
	incoming: InstrumentationManifestContent;
	resolveGithub: boolean;
	contextId: string;
};

const withoutVerification = (
	incoming: InstrumentationManifestContent,
): InstrumentationManifestContent => ({
	schema_version: incoming.schema_version,
	...(incoming.sourceRoots ? { sourceRoots: incoming.sourceRoots } : {}),
	sources: incoming.sources,
});

export const persistVerifiedManifestDelta = async (
	input: PersistVerifiedManifestDeltaInput,
): Promise<void> => {
	if (input.resolveGithub) {
		const github = await ProjectIntegrations.getGithubWriteContext(
			input.projectId,
			input.organizationId,
			input.contextId,
		);

		if (github) {
			const resolved = await Github.resolveManifestSources({
				manifest: input.incoming,
				repoFullName: github.repoFullName,
				release: input.release,
				client: Github.forInstallation(github.installationId),
			});

			await InstrumentationManifests.mergeUpsert({
				organizationId: input.organizationId,
				projectId: input.projectId,
				release: input.release,
				manifest: resolved.manifest,
			});

			return;
		}
	}

	await InstrumentationManifests.mergeUpsert({
		organizationId: input.organizationId,
		projectId: input.projectId,
		release: input.release,
		manifest: withoutVerification(input.incoming),
	});
};
