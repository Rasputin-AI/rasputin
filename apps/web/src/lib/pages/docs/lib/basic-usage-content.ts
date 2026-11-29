import { type DocsPlatform, getDocsPath } from './docs-platform';

type ServerUsageOption = {
	name: string;
	requirement: string;
	description: string;
	href?: string;
};

export const getServerUsageClientOptions = (platform: DocsPlatform): ServerUsageOption[] => [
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
		description: 'The Git commit SHA for this deployment.',
		href: getDocsPath(platform, 'configureReleases'),
	},
	{
		name: 'moduleUrl',
		requirement: 'Optional',
		description: 'Helps normalize local stack paths. Use import.meta.url.',
	},
	{
		name: 'repoRoot',
		requirement: 'Optional',
		description: 'A local filesystem display root. It does not control source identity.',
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
		name: 'executionRecorder',
		requirement: 'Optional',
		description: 'Turns on the runtime recorder (arguments, returns, call history on errors).',
		href: getDocsPath(platform, 'runtimeRecorderOverview'),
	},
];
