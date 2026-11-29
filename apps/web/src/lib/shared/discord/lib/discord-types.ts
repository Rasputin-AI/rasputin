import type { DiscordGuildConnectionSummary } from '~core/data-types';

export type DiscordStatus = {
	connected: boolean;
	connections: DiscordGuildConnectionSummary[];
};

export type DiscordCallbackResult = { kind: 'connected' } | { kind: 'error'; message: string };
