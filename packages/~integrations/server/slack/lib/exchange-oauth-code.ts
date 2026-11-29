import { WebClient } from '@slack/web-api';
import { getSlackOAuthClientId, getSlackOAuthClientSecret } from './init-slack-oauth-client';
import type { SlackOAuthAccess } from './slack-oauth-types';

export const exchangeOAuthCode = async (
	code: string,
	redirectUri: string,
): Promise<SlackOAuthAccess | null> => {
	try {
		const result = await new WebClient().oauth.v2.access({
			client_id: getSlackOAuthClientId(),
			client_secret: getSlackOAuthClientSecret(),
			code,
			redirect_uri: redirectUri,
		});

		const teamId = result.team?.id;
		const botUserId = result.bot_user_id;
		const botToken = result.access_token;
		if (!teamId || !botUserId || !botToken) return null;

		return {
			teamId,
			teamName: result.team?.name || teamId,
			botUserId,
			botToken,
		};
	} catch {
		return null;
	}
};
