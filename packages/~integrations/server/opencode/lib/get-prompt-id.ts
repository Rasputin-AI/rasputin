import type { ConversationMessageSchema } from '~db/schemas';

export const getPromptId = (
	prompt: Pick<ConversationMessageSchema, 'id' | 'created_at' | 'source_message_ids'>,
): string => {
	if (prompt.source_message_ids[0]) return prompt.source_message_ids[0];

	// Keep OpenCode's chronological ID prefix while making delivery retries identify the same turn.
	const time = ((BigInt(prompt.created_at.getTime()) << 12n) & 0xffffffffffffn)
		.toString(16)
		.padStart(12, '0');

	return `msg_${time}_rasputin_${prompt.id.replaceAll('-', '')}`;
};

export const getConversationPromptId = (sourceId: string): string | null => {
	const match = /^msg_[0-9a-f]{12}_rasputin_([0-9a-f]{32})$/.exec(sourceId);
	if (!match) return null;
	const id = match[1]!;
	return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
};
