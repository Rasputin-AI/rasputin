import env from '~env';
import { initSlackClient } from './init-slack-client';
import { initSlackOAuthClient } from './init-slack-oauth-client';

export const initSlack = async (): Promise<void> => {
	if (env.features.internalSlack) await initSlackClient();
	if (env.features.slack) await initSlackOAuthClient();
};
