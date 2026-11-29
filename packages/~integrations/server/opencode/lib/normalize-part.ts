import type { ConversationPart } from '~db/schemas';
import { normalizeTool } from './normalize-tool';

export const normalizePart = (
	part: Record<string, unknown>,
	messageId: string,
	index: number,
): ConversationPart | null => {
	const partId = typeof part.id === 'string' && part.id ? part.id : `${messageId}:${index}`;

	const identity = {
		id: partId,
		source: { message_id: messageId, part_id: partId },
	};

	if (part.type === 'text' || part.type === 'reasoning') {
		if (part.ignored === true) return null;
		if (typeof part.text === 'string') {
			return part.text.trim() ? { ...identity, type: part.type, text: part.text } : null;
		}
	}

	if (part.type === 'tool') return normalizeTool(part, identity);

	if (['step-start', 'step-finish', 'snapshot'].includes(String(part.type))) return null;

	return {
		...identity,
		type: 'unknown',
		kind: typeof part.type === 'string' ? part.type : 'unknown',
		payload: part,
	};
};
