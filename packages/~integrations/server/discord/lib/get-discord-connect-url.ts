import { getDiscordApplicationId } from './init-discord-client';

const BOT_PERMISSIONS = 633836241673280n;

export const getDiscordConnectUrl = (state: string, redirectUri: string): string => {
	const params = new URLSearchParams({
		client_id: getDiscordApplicationId(),
		permissions: BOT_PERMISSIONS.toString(),
		scope: 'bot',
		response_type: 'code',
		redirect_uri: redirectUri,
		state,
	});

	return `https://discord.com/oauth2/authorize?${params.toString()}`;
};
