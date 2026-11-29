import type { ConversationMessageSchema, ConversationPart } from '~db/schemas';

export const message = (
	id: string,
	parts: ConversationPart[] = [],
	role: 'assistant' | 'user' = 'assistant',
	position = '1',
): ConversationMessageSchema => ({
	id,
	conversation_id: 'conversation',
	position,
	reply_to_message_id: null,
	role,
	sender_type: role === 'user' ? 'user' : 'agent',
	sender_user_id: role === 'user' ? 'user' : null,
	sender_agent_key: role === 'assistant' ? 'investigator' : null,
	status: 'completed',
	content: { version: 1, parts },
	source_message_ids: [],
	model_id: null,
	error: null,
	created_at: new Date(),
	updated_at: new Date(),
	started_at: null,
	completed_at: new Date(),
});
