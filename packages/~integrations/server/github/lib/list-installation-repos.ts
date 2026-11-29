import type { GithubRepo } from '~core/data-types';
import { getInstallationOctokit } from './get-github-octokit';

export const listInstallationRepos = async (installationId: number): Promise<GithubRepo[]> => {
	const octokit = getInstallationOctokit(installationId);

	return octokit.paginate(octokit.apps.listReposAccessibleToInstallation, {
		installation_id: installationId,
		per_page: 100,
	});
};
