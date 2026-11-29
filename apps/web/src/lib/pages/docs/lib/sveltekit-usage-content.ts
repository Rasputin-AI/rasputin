import { ROUTES } from '~core/constants';

export const sveltekitCaptureExceptionExample = `try {
  await chargeCustomer();
} catch (error) {
  const observation = scope.observeError(error);
  server.captureException(error, { observation });
}`;

export const sveltekitFlushExample = `await server.flush();`;

type SveltekitOption = {
	name: string;
	requirement: string;
	description: string;
	href?: string;
};

export const sveltekitServerOptions: SveltekitOption[] = [
	{
		name: 'dsn',
		requirement: 'Required',
		description: 'Public project DSN from project settings. Used only to send events.',
	},
	{
		name: 'projectApiKey',
		requirement: 'Required',
		description: 'Secret project API key for deploy announcement and source-inventory upload.',
	},
	{
		name: 'environment',
		requirement: 'Required',
		description: 'Where the error happened: local, staging, or production.',
	},
	{
		name: 'release',
		requirement: 'Required',
		description: 'The Git commit SHA for this deployment. Use the same SHA on the Vite plugin.',
		href: ROUTES.web.documentation.sdks.sveltekit.releaseSetup,
	},
	{
		name: 'enabled',
		requirement: 'Optional',
		description: 'Turns reporting on or off. Defaults to true.',
	},
	{
		name: 'logSuccess',
		requirement: 'Optional',
		description:
			'Prints a configuration summary when setup succeeds. Defaults to false; set to true to enable.',
	},
	{
		name: 'installGlobalHandlers',
		requirement: 'Optional',
		description:
			'Watch process uncaughtException and unhandledRejection. Defaults to off; set to true to enable.',
	},
	{
		name: 'executionRecorder',
		requirement: 'Optional',
		description: 'Limits and redaction for the runtime recorder (on after install).',
		href: ROUTES.web.documentation.sdks.sveltekit.runtimeRecorder.overview,
	},
	{
		name: 'moduleUrl',
		requirement: 'Optional',
		description: 'Helps normalize local stack paths. Use import.meta.url.',
	},
	{
		name: 'sourceRoot',
		requirement: 'Optional',
		description:
			'The Git folder for a single-package service when automatic matching is ambiguous.',
	},
	{
		name: 'sourceRoots',
		requirement: 'Optional',
		description: 'Package-name to Git-folder mappings for an ambiguous monorepo.',
	},
	{
		name: 'apiUrl',
		requirement: 'Optional',
		description: 'Override the API origin from the DSN. Leave unset unless you self-host.',
	},
];
