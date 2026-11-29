import type { ConversationMessageSchema } from '~db/schemas';

export type ActiveConversationTurn = {
	reply: ConversationMessageSchema;
	prompt: ConversationMessageSchema;
	previousPromptId: string | null;
};
