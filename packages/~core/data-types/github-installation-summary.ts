export type GithubAccountType = 'Organization' | 'User';

export type GithubInstallationSummary = {
	id: string;
	account_login: string;
	account_type: GithubAccountType;
	avatar_url: string | null;
};
