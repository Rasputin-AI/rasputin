import { toasts } from '~ui/lib/toasts';
import { connectSlack } from './connect-slack';

export const startSlackConnect = async (returnTo: string): Promise<void> => {
	const result = await connectSlack(returnTo);

	if (!result.success || !result.url) {
		toasts.error(result.errorMessage ?? 'Failed to start Slack connection');
		return;
	}

	window.location.href = result.url;
};
