import { toasts } from '~ui/lib/toasts';
import { connectDiscord } from './connect-discord';

export const startDiscordConnect = async (returnTo: string): Promise<void> => {
	const result = await connectDiscord(returnTo);

	if (!result.success || !result.url) {
		toasts.error(result.errorMessage ?? 'Failed to start Discord connection');
		return;
	}

	window.location.href = result.url;
};
