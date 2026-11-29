import { sql } from 'kysely';
import { jsonObjectFrom } from 'kysely/helpers/postgres';
import { TABLES } from '~core/constants';
import type { ActiveConversationTurn } from '~core/data-types';
import { db } from '../../..';
import { conversationMessageSchema } from '../../../schemas';

export const loadConversationTurn = async (
	conversationId: string,
	promptId?: string,
): Promise<ActiveConversationTurn | null> => {
	let query = db
		.selectFrom(`${TABLES.ConversationMessage} as reply`)
		.selectAll('reply')
		.select((eb) => [
			jsonObjectFrom(
				eb
					.selectFrom(`${TABLES.ConversationMessage} as prompt`)
					.selectAll('prompt')
					.select(sql<string>`prompt.position::text`.as('position'))
					.whereRef('prompt.id', '=', 'reply.reply_to_message_id'),
			).as('prompt'),
			eb
				.selectFrom(`${TABLES.ConversationMessage} as previous`)
				.select(sql<string>`previous.source_message_ids[1]`.as('source_id'))
				.whereRef('previous.conversation_id', '=', 'reply.conversation_id')
				.where('previous.role', '=', 'user')
				.where(sql<boolean>`cardinality(previous.source_message_ids) > 0`)
				.whereRef('previous.position', '<', 'reply.position')
				.whereRef('previous.id', '!=', 'reply.reply_to_message_id')
				.orderBy('previous.position', 'desc')
				.limit(1)
				.as('previousPromptId'),
		])
		.where('reply.conversation_id', '=', conversationId)
		.where('reply.role', '=', 'assistant')
		.$if(!!promptId, (query) => query.where('reply.reply_to_message_id', '=', promptId!));

	if (!promptId) query = query.where('reply.status', 'in', ['pending', 'running']);

	const row = await query.executeTakeFirst();
	if (!row?.prompt) return null;

	return {
		reply: conversationMessageSchema.parse(row),
		prompt: conversationMessageSchema.parse(row.prompt),
		previousPromptId: row.previousPromptId,
	};
};
