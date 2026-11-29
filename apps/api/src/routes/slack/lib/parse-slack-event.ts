export type ParsedSlackEvent =
	| { kind: 'url_verification'; challenge: string }
	| { kind: 'uninstall'; teamId: string }
	| { kind: 'ignored' };

const isJsonObject = (value: unknown): value is Record<string, unknown> => {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const UNINSTALL_EVENT_TYPES = new Set(['app_uninstalled', 'tokens_revoked']);

export const parseSlackEvent = (rawBody: string): ParsedSlackEvent | null => {
	let value: unknown;
	try {
		value = JSON.parse(rawBody);
	} catch {
		return null;
	}

	if (!isJsonObject(value) || typeof value.type !== 'string') return { kind: 'ignored' };

	if (value.type === 'url_verification') {
		if (typeof value.challenge !== 'string') return null;
		return { kind: 'url_verification', challenge: value.challenge };
	}

	if (value.type !== 'event_callback' || typeof value.team_id !== 'string') {
		return { kind: 'ignored' };
	}

	if (!isJsonObject(value.event) || typeof value.event.type !== 'string') {
		return { kind: 'ignored' };
	}

	if (!UNINSTALL_EVENT_TYPES.has(value.event.type)) return { kind: 'ignored' };
	return { kind: 'uninstall', teamId: value.team_id };
};
