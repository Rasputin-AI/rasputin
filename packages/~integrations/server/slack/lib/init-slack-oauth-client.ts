import env from '~env';

let stateSecret: string | undefined;
let clientId: string | undefined;
let clientSecret: string | undefined;
let signingSecret: string | undefined;

export const initSlackOAuthClient = async (): Promise<void> => {
	const appClientId = env.slack.productionApp.CLIENT_ID;
	const secret = env.slack.productionApp.STATE_SECRET;
	const appClientSecret = env.slack.productionApp.CLIENT_SECRET;
	const appSigningSecret = env.slack.productionApp.SIGNING_SECRET;

	if (!appClientId) throw new Error('SLACK_PRODUCTION_APP_CLIENT_ID is not set');
	if (!secret) throw new Error('SLACK_PRODUCTION_APP_STATE_SECRET is not set');
	if (!appClientSecret) throw new Error('SLACK_PRODUCTION_APP_CLIENT_SECRET is not set');
	if (!appSigningSecret) throw new Error('SLACK_PRODUCTION_APP_SIGNING_SECRET is not set');

	clientId = appClientId;
	stateSecret = secret;
	clientSecret = appClientSecret;
	signingSecret = appSigningSecret;
};

export const getSlackOAuthStateSecret = (): string => {
	if (!stateSecret) throw new Error('Slack OAuth is not initialized');
	return stateSecret;
};

export const getSlackOAuthClientId = (): string => {
	if (!clientId) throw new Error('Slack OAuth is not initialized');
	return clientId;
};

export const getSlackOAuthClientSecret = (): string => {
	if (!clientSecret) throw new Error('Slack OAuth is not initialized');
	return clientSecret;
};

export const getSlackOAuthSigningSecret = (): string => {
	if (!signingSecret) throw new Error('Slack OAuth is not initialized');
	return signingSecret;
};
