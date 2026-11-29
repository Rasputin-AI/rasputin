import type { GithubCallbackResult } from './github-types';

export const consumeGithubCallbackParams = (url: URL): GithubCallbackResult | null => {
	const github = url.searchParams.get('github');
	if (!github) return null;

	let result: GithubCallbackResult;
	if (github === 'connected') {
		result = { kind: 'connected' };
	} else if (github === 'pending') {
		result = {
			kind: 'pending',
			message:
				url.searchParams.get('github_message') ??
				'Access request sent to your GitHub organization admin',
		};
	} else {
		result = {
			kind: 'error',
			message: url.searchParams.get('github_error') ?? 'Failed to connect GitHub',
		};
	}

	url.searchParams.delete('github');
	url.searchParams.delete('github_error');
	url.searchParams.delete('github_message');
	return result;
};
