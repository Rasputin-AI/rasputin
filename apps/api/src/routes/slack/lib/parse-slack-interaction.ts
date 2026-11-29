export type SlackBlockAction = {
	channelId: string;
	messageId: string | null;
	actionId: string;
	responseUrl: string;
};

export type ParsedSlackInteraction =
	| { status: 'action'; action: SlackBlockAction }
	| { status: 'ignored' }
	| { status: 'missing_payload' }
	| { status: 'invalid_payload' };

const isJsonObject = (value: unknown): value is Record<string, unknown> => {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
};

export const parseSlackBlockAction = (value: unknown): SlackBlockAction | null => {
	if (!isJsonObject(value) || value.type !== 'block_actions') return null;
	if (typeof value.response_url !== 'string') return null;
	if (!isJsonObject(value.channel) || typeof value.channel.id !== 'string') return null;
	if (!Array.isArray(value.actions)) return null;

	const action = value.actions[0];
	if (!isJsonObject(action) || typeof action.action_id !== 'string') return null;

	const message = isJsonObject(value.message) ? value.message : null;
	const messageId = message && typeof message.ts === 'string' ? message.ts : null;

	return {
		channelId: value.channel.id,
		messageId,
		actionId: action.action_id,
		responseUrl: value.response_url,
	};
};

export const parseSlackInteraction = (rawBody: string): ParsedSlackInteraction => {
	const payloadText = new URLSearchParams(rawBody).get('payload');
	if (!payloadText) return { status: 'missing_payload' };

	let parsed: unknown;
	try {
		parsed = JSON.parse(payloadText);
	} catch {
		return { status: 'invalid_payload' };
	}

	const action = parseSlackBlockAction(parsed);
	if (!action) return { status: 'ignored' };
	return { status: 'action', action };
};
