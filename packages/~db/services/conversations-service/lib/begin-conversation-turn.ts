import { uuidv7 } from 'uuidv7';
import { CONVERSATION_CONTENT_VERSION, TABLES } from '~core/constants';
import type { ConversationSender } from '~core/data-types';
import { db } from '../../..';
import { toJsonb } from '../../../helpers';
import { conversationMessageSchema } from '../../../schemas';

export const beginConversationTurn = async (input: {
	conversationId: string;
	sender: ConversationSender;
	text: string;
}) =>
	db.transaction().execute(async (trx) => {
		const { conversationId, sender, text } = input;

		const conversation = await trx
			.selectFrom(TABLES.Conversation)
			.selectAll()
			.where('id', '=', conversationId)
			.forUpdate()
			.executeTakeFirstOrThrow();

		if (conversation.status === 'closed') throw new Error('This conversation is closed.');

		const active = await trx
			.selectFrom(TABLES.ConversationMessage)
			.select('id')
			.where('conversation_id', '=', conversation.id)
			.where('role', '=', 'assistant')
			.where('status', 'in', ['pending', 'running'])
			.executeTakeFirst();

		if (active) return null;

		const promptId = uuidv7();
		const replyId = uuidv7();

		const rows = await trx
			.insertInto(TABLES.ConversationMessage)
			.values([
				{
					id: promptId,
					conversation_id: conversation.id,
					role: 'user',
					sender_type: sender.type,
					sender_user_id: sender.type === 'user' ? sender.user_id : null,
					sender_agent_key: sender.type === 'agent' ? sender.agent_key : null,
					status: 'completed',
					content: toJsonb({
						version: CONVERSATION_CONTENT_VERSION,
						parts: [{ id: uuidv7(), type: 'text', text }],
					}),
				},
				{
					id: replyId,
					conversation_id: conversation.id,
					reply_to_message_id: promptId,
					role: 'assistant',
					sender_type: 'agent',
					sender_agent_key: conversation.agent_key,
					status: 'running',
					started_at: new Date(),
				},
			])
			.returningAll()
			.execute();

		const messages = rows.map((row) => conversationMessageSchema.parse(row));

		return {
			prompt: messages.find((row) => row.id === promptId)!,
			reply: messages.find((row) => row.id === replyId)!,
		};
	});
