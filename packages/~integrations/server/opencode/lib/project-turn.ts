import { CONVERSATION_CONTENT_VERSION } from '~core/constants';
import type { ConversationMessageSchema } from '~db/schemas';
import { normalizeMessage } from './normalize-message';
import type { OpenCodeMessage } from './types';

export const projectTurn = (
	reply: ConversationMessageSchema,
	messages: OpenCodeMessage[],
): ConversationMessageSchema => {
	const normalized = messages.map((message) =>
		normalizeMessage(message, { type: 'agent', agent_key: reply.sender_agent_key! }),
	);

	const last = normalized.at(-1);
	const error = normalized.findLast((message) => message.error)?.error ?? null;

	return {
		...reply,
		model_id: last?.model_id ?? reply.model_id,
		error,
		content: {
			version: CONVERSATION_CONTENT_VERSION,
			parts: normalized.flatMap((message) => message.content.parts),
		},
		source_message_ids: [...new Set(normalized.flatMap((message) => message.source_message_ids))],
	};
};
