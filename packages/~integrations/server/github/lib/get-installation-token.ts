import { getInstallationOctokit } from './get-github-octokit';

export const getInstallationToken = async (installationId: number): Promise<string> => {
	const octokit = getInstallationOctokit(installationId);
	const auth = await octokit.auth({ type: 'installation' });

	if (!auth || typeof auth !== 'object' || !('token' in auth) || typeof auth.token !== 'string') {
		throw new Error('GitHub did not return an installation token');
	}

	return auth.token;
};
