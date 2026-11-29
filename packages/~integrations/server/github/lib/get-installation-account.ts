import type { GithubAccountType } from '~core/data-types';
import { getAppOctokit } from './get-github-octokit';

type GithubInstallationAccount = {
	accountLogin: string;
	accountType: GithubAccountType;
	avatarUrl: string | null;
};

export const getInstallationAccount = async (
	installationId: number,
): Promise<GithubInstallationAccount | null> => {
	const octokit = getAppOctokit();
	const { data } = await octokit.apps.getInstallation({ installation_id: installationId });

	if (data.target_type !== 'Organization' && data.target_type !== 'User') return null;

	const account = data.account;
	if (!account) return null;

	const login = 'login' in account ? account.login : 'slug' in account ? account.slug : null;
	if (!login) return null;

	return {
		accountLogin: login,
		accountType: data.target_type,
		avatarUrl: account.avatar_url ?? null,
	};
};
