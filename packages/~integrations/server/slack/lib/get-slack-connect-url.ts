import { getSlackOAuthClientId } from './init-slack-oauth-client';

const BOT_SCOPES = 'chat:write,chat:write.public';

export const getSlackConnectUrl = (state: string, redirectUri: string): string => {
	const params = new URLSearchParams({
		client_id: getSlackOAuthClientId(),
		scope: BOT_SCOPES,
		redirect_uri: redirectUri,
		state,
	});

	return `https://slack.com/oauth/v2/authorize?${params.toString()}`;
};
