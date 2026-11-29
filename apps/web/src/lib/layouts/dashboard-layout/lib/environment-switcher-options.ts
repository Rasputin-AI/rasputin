import type { Environment } from '~db/schemas/schema-primitives';

const PILL_LAYOUT = 'inline-flex items-center rounded-pill border px-2 py-0.5 text-xs font-medium';

export const ENVIRONMENT_SWITCHER_LABEL: Record<Environment, string> = {
	local: 'Local',
	staging: 'Staging',
	production: 'Production',
};

export const ENVIRONMENT_SWITCHER_OPTIONS = [
	'local',
	'staging',
	'production',
] as const satisfies readonly Environment[];

export const environmentPillClass = (environment: Environment): string => {
	switch (environment) {
		case 'local':
			return `${PILL_LAYOUT} border-pill-info-border bg-pill-info-bg text-pill-info-fg`;
		case 'staging':
			return `${PILL_LAYOUT} border-pill-warning-border bg-pill-warning-bg text-pill-warning-fg`;
		case 'production':
			return `${PILL_LAYOUT} border-border-brand-button bg-brand-button text-white`;
	}
};
