import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { db } from '../../..';

export const acknowledgeConversationPrompt = async (
	conversationId: string,
	promptId: string,
	nativeId: string,
) => {
	await db
		.updateTable(TABLES.ConversationMessage)
		.set({
			source_message_ids: [nativeId],
			updated_at: new Date(),
		})
		.where('conversation_id', '=', conversationId)
		.where('id', '=', promptId)
		.where(sql<boolean>`cardinality(source_message_ids) = 0`)
		.execute();
};
