import type { Environment } from '~db/schemas/schema-primitives';

export const CAPTURE_ENVIRONMENT_OPTIONS: { value: Environment; label: string }[] = [
	{ value: 'local', label: 'Local' },
	{ value: 'staging', label: 'Staging' },
	{ value: 'production', label: 'Production' },
];
