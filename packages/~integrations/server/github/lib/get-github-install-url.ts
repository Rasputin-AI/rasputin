import env from '~env';

export const getGithubInstallUrl = (state: string): string => {
	const params = new URLSearchParams({ state });
	return `https://github.com/apps/${env.github.SLUG}/installations/new?${params.toString()}`;
};
