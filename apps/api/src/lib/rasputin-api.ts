import { type RasputinElysia, RasputinInit } from '@rasputin-ai/elysia';
import env from '~env';

if (env.features.dogfooding) {
	if (!env.rasputinProjects.server.RASPUTIN_API_SERVER_DSN_URL) {
		throw new Error('RASPUTIN_API_SERVER_DSN_URL is not set');
	}

	if (!env.rasputinProjects.server.RASPUTIN_PROJECT_API_SERVER_KEY) {
		throw new Error('RASPUTIN_PROJECT_API_SERVER_KEY is not set');
	}
}

const { client, plugin } = RasputinInit({
	dsn: env.rasputinProjects.server.RASPUTIN_API_SERVER_DSN_URL ?? '',
	projectApiKey: env.rasputinProjects.server.RASPUTIN_PROJECT_API_SERVER_KEY ?? '',
	release: process.env.RASPUTIN_RELEASE!,
	environment: env.ENVIRONMENT === 'prod' ? 'production' : 'local',
	enabled: env.features.dogfooding && env.ENVIRONMENT === 'prod',
	executionRecorder: {
		sessions: false,
	},
});

export const rasputin: RasputinElysia['client'] = client;
export const rasputinPlugin: RasputinElysia['plugin'] = plugin;
