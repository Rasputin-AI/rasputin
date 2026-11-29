import { GithubInstallations } from '../../github-installations-service/github-installations-service';
import { getGithubByProjectId } from './get-github-by-project-id';
import type { GithubWriteContext } from './github-write-context';

const readRepoFullName = (config: unknown): string | null => {
	if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
	if (!('repo_full_name' in config)) return null;
	const repoFullName = config.repo_full_name;
	if (typeof repoFullName !== 'string' || !repoFullName) return null;
	return repoFullName;
};

export const getGithubWriteContext = async (
	projectId: string,
	organizationId: string,
	contextId: string,
): Promise<GithubWriteContext | null> => {
	const integration = await getGithubByProjectId(projectId, contextId);
	if (!integration?.github_installation_id) return null;

	const installation = await GithubInstallations.getById(
		integration.github_installation_id,
		organizationId,
		contextId,
	);

	if (!installation) return null;

	const repoFullName = readRepoFullName(integration.config);
	if (!repoFullName) return null;

	return {
		installationId: Number(installation.installation_id),
		repoFullName,
	};
};
