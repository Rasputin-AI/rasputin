import { toasts } from '~ui/lib/toasts';
import { connectGithub } from './connect-github';

export const startGithubConnect = async (returnTo: string): Promise<void> => {
	const result = await connectGithub(returnTo);

	if (!result.success || !result.url) {
		toasts.error(result.errorMessage ?? 'Failed to start GitHub connection');
		return;
	}

	window.location.href = result.url;
};
