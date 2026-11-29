import type { GithubInstallationSummary } from '~core/data-types';

export type GithubStatus = {
	connected: boolean;
	installations: GithubInstallationSummary[];
};

export type GithubCallbackResult =
	| { kind: 'connected' }
	| { kind: 'pending'; message: string }
	| { kind: 'error'; message: string };
