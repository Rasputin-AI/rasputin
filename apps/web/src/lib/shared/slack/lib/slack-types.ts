import type { SlackInstallationSummary } from '~core/data-types';

export type SlackStatus = {
	connected: boolean;
	connections: SlackInstallationSummary[];
};

export type SlackCallbackResult = { kind: 'connected' } | { kind: 'error'; message: string };
