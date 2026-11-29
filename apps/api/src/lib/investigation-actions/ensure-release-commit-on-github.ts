import { TABLES } from '~core/constants';
import { db } from '~db';
import { ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';

type ReleaseCommitCheck =
	| { action: 'ok' }
	| { action: 'skipped'; reason: 'release_not_on_github'; release: string }
	| { action: 'skipped'; reason: 'github_unavailable' | 'missing_deploy' };

export const ensureReleaseCommitOnGithub = async (
	input: {
		organizationId: string;
		projectId: string;
		deployId: string;
	},
	contextId: string,
): Promise<ReleaseCommitCheck> => {
	const [github, deploy] = await Promise.all([
		ProjectIntegrations.getGithubWriteContext(input.projectId, input.organizationId, contextId),
		db
			.selectFrom(TABLES.Deploy)
			.select('release')
			.where('id', '=', input.deployId)
			.executeTakeFirst(),
	]);

	if (!deploy) return { action: 'skipped', reason: 'missing_deploy' };
	// No GitHub connection means we cannot look up the SHA; launch still proceeds.
	if (!github) return { action: 'ok' };

	try {
		const client = Github.forInstallation(github.installationId);
		const lookup = await client.hasCommit(github.repoFullName, deploy.release);
		if ('error' in lookup) return { action: 'skipped', reason: 'github_unavailable' };
		if (!lookup.exists) {
			return { action: 'skipped', reason: 'release_not_on_github', release: deploy.release };
		}
		return { action: 'ok' };
	} catch {
		return { action: 'skipped', reason: 'github_unavailable' };
	}
};
