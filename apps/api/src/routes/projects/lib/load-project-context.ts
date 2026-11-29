import { TABLES } from '~core/constants';
import type { ProjectContext } from '~core/data-types';
import { db } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { ProjectIntegrations } from '~db/services';

const ENVIRONMENTS: Environment[] = ['local', 'staging', 'production'];

const githubRepoFullName = (config: unknown): string | null => {
	if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
	if (!('repo_full_name' in config)) return null;
	const repoFullName = config.repo_full_name;
	if (typeof repoFullName !== 'string' || !repoFullName) return null;
	return repoFullName;
};

export const loadProjectContext = async (
	projectId: string,
	organizationId: string,
	contextId: string,
): Promise<ProjectContext> => {
	const [github, deployRows] = await Promise.all([
		ProjectIntegrations.getGithubByProjectId(projectId, contextId),
		Promise.all(
			ENVIRONMENTS.map((environment) =>
				db
					.selectFrom(TABLES.Deploy)
					.select(['id', 'release', 'environment', 'first_seen_at'])
					.where('project_id', '=', projectId)
					.where('organization_id', '=', organizationId)
					.where('environment', '=', environment)
					.orderBy('first_seen_at', 'desc')
					.orderBy('id', 'desc')
					.limit(1)
					.executeTakeFirst(),
			),
		),
	]);

	return {
		github_repo_full_name: githubRepoFullName(github?.config),
		latest_deploys: deployRows.filter((row) => row !== undefined),
	};
};
