import { Composio as ComposioClient } from '@composio/core';
import env from '~env';

let client: ComposioClient | undefined;
let apiKey: string | undefined;

export const initComposioClient = async (): Promise<void> => {
	if (!env.features.composio) return;

	const key = env.composio.API_KEY;
	const sessionKey = env.composio.SESSION_API_KEY;

	if (!key) throw new Error('COMPOSIO_API_KEY is not set');
	if (!sessionKey) throw new Error('COMPOSIO_SESSION_API_KEY is not set');

	apiKey = key;
	client = new ComposioClient({ apiKey: key });
};

export const getComposioClient = (): ComposioClient => {
	if (!client) throw new Error('Composio is not initialized');
	return client;
};

export const getComposioApiKey = (): string => {
	if (!apiKey) throw new Error('Composio is not initialized');
	return apiKey;
};
