import { RasputinInit } from '@rasputin-ai/node';
import env from '~env';

if (!env.core.HASH_PEPPER) throw new Error('HASH_PEPPER is not set');
if (!env.core.OPENCODE_SERVER_HASH_PEPPER)
	throw new Error('OPENCODE_SERVER_HASH_PEPPER is not set');

if (env.features.dogfooding) {
	if (!env.rasputinProjects.worker.RASPUTIN_WORKER_DSN_URL) {
		throw new Error('RASPUTIN_WORKER_DSN_URL is not set');
	}

	if (!env.rasputinProjects.worker.RASPUTIN_PROJECT_WORKER_KEY) {
		throw new Error('RASPUTIN_PROJECT_WORKER_KEY is not set');
	}
}

export const rasputin = RasputinInit({
	dsn: env.rasputinProjects.worker.RASPUTIN_WORKER_DSN_URL ?? '',
	projectApiKey: env.rasputinProjects.worker.RASPUTIN_PROJECT_WORKER_KEY ?? '',
	release: process.env.RASPUTIN_RELEASE!,
	environment: env.ENVIRONMENT === 'prod' ? 'production' : 'local',
	enabled: env.features.dogfooding && env.ENVIRONMENT === 'prod',
	installTransportSignalHandlers: false,
	executionRecorder: {
		maxDepth: 5,
		sessions: false,
		alwaysCaptureValues: true,
	},
});
