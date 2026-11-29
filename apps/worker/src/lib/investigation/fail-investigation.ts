import { TABLES } from '~core/constants';
import type { ActiveConversationTurn } from '~core/data-types';
import { db } from '~db';
import { Conversations } from '~db/services';
import { notifyInvestigationFailed } from '../notifications/notify-investigation';
import { OPENCODE_PROMPT } from './investigation-config';

export const failInvestigation = async (
	investigationId: string,
	reason: string,
	contextId: string,
	claimGeneration: number,
) => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.select('conversation_id')
		.where('id', '=', investigationId)
		.where('status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirst();

	if (!row) return;

	let active: ActiveConversationTurn | null = null;
	if (row.conversation_id) {
		active = await Conversations.loadTurn(row.conversation_id);
	}

	if (!active && row.conversation_id) {
		const conversation = await db
			.selectFrom(TABLES.Conversation)
			.select('status')
			.where('id', '=', row.conversation_id)
			.executeTakeFirst();

		if (conversation?.status === 'open') {
			await Conversations.beginTurn({
				conversationId: row.conversation_id,
				text: OPENCODE_PROMPT,
				sender: { type: 'system' },
			});
			active = await Conversations.loadTurn(row.conversation_id);
		}
	}

	if (active) {
		const saved = await Conversations.completeTurn({
			conversationId: active.reply.conversation_id,
			replyId: active.reply.id,
			promptSourceId: null,
			reply: { ...active.reply, error: { name: 'InvestigationError', message: reason } },
			status: 'failed',
			artifacts: null,
			contextId,
			claimGeneration,
			usage: {
				inputTokens: 0,
				outputTokens: 0,
				cacheReadTokens: 0,
				cacheWriteTokens: 0,
				requestCount: 0,
			},
		});

		if (saved) await notifyInvestigationFailed(investigationId, contextId);

		return;
	}

	const updated = await db
		.updateTable(TABLES.Investigation)
		.set({
			status: 'failed',
			completed_at: new Date(),
		})
		.where('id', '=', investigationId)
		.where('status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirst();

	if (Number(updated.numUpdatedRows)) await notifyInvestigationFailed(investigationId, contextId);
};
