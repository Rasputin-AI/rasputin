import { WebClient } from '@slack/web-api';

export const revokeBotToken = async (botToken: string): Promise<void> => {
	await new WebClient(botToken).auth.revoke();
};
