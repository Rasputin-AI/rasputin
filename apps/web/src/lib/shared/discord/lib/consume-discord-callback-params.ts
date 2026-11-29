import type { DiscordCallbackResult } from './discord-types';

export const consumeDiscordCallbackParams = (url: URL): DiscordCallbackResult | null => {
	const discord = url.searchParams.get('discord');
	if (!discord) return null;

	let result: DiscordCallbackResult;
	if (discord === 'connected') {
		result = { kind: 'connected' };
	} else {
		result = {
			kind: 'error',
			message: url.searchParams.get('discord_error') ?? 'Failed to connect Discord',
		};
	}

	url.searchParams.delete('discord');
	url.searchParams.delete('discord_error');
	return result;
};
