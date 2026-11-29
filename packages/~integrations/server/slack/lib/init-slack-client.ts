import { WebClient } from '@slack/web-api';
import env from '~env';

let client: WebClient | undefined;

export const initSlackClient = async (): Promise<void> => {
	const botUserOauthToken = env.slack.INTERNAL_BOT_USER_OAUTH_TOKEN;
	if (!botUserOauthToken) throw new Error('SLACK_INTERNAL_BOT_USER_OAUTH_TOKEN is not set');

	client = new WebClient(botUserOauthToken);
};

export const getSlackClient = (): WebClient => {
	if (!client) throw new Error('Slack is not initialized');
	return client;
};
