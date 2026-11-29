import env from '~env';

let stateSecret: string | undefined;
let appId: string | undefined;
let privateKey: string | undefined;

export const initGithub = async (): Promise<void> => {
	const loadedStateSecret = env.github.GITHUB_STATE_SECRET;
	const loadedAppId = env.github.APP_ID;
	const loadedPrivateKey = env.github.APP_PRIVATE_KEY;
	const webhookSecret = env.github.GITHUB_WEBHOOK_SECRET;
	const slug = env.github.SLUG;

	if (!loadedStateSecret) throw new Error('GITHUB_STATE_SECRET is not set');
	if (!loadedAppId) throw new Error('GITHUB_APP_ID is not set');
	if (!loadedPrivateKey) throw new Error('GITHUB_APP_PRIVATE_KEY is not set');
	if (!webhookSecret) throw new Error('GITHUB_WEBHOOK_SECRET is not set');
	if (!slug) throw new Error('GITHUB_SLUG is not set');

	stateSecret = loadedStateSecret;
	appId = loadedAppId;
	privateKey = loadedPrivateKey;
};

export const getGithubAppCredentials = () => {
	if (!appId || !privateKey) throw new Error('Github is not initialized');
	return { appId, privateKey };
};

export const getGithubStateSecret = () => {
	if (!stateSecret) throw new Error('Github is not initialized');
	return stateSecret;
};
