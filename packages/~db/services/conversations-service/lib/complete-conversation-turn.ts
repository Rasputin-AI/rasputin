import { TABLES } from '~core/constants';
import type { ConversationUsage } from '~core/data-types';
import { db } from '../../..';
import { toJsonb } from '../../../helpers';
import type {
	ConversationArtifacts,
	ConversationMessageSchema,
	ConversationPart,
} from '../../../schemas';
import { recordConversationTurnUsage } from './record-conversation-turn-usage';
import { saveConversationRevisions } from './save-conversation-revisions';
import { updateInvestigationFromTurn } from './update-investigation-from-turn';

export type CompleteConversationTurnInput = {
	conversationId: string;
	replyId: string;
	promptSourceId: string | null;
	reply: Pick<ConversationMessageSchema, 'content' | 'source_message_ids' | 'model_id' | 'error'>;
	status: 'completed' | 'failed' | 'cancelled';
	artifacts: ConversationArtifacts | null;
	usage: ConversationUsage;
	contextId: string;
	claimGeneration?: number;
};

export const completeConversationTurn = async (input: CompleteConversationTurnInput) =>
	db.transaction().execute(async (trx) => {
		const investigation = await trx
			.selectFrom(TABLES.Investigation)
			.select(['id', 'status', 'claim_generation', 'agent_version'])
			.where('conversation_id', '=', input.conversationId)
			.forUpdate()
			.executeTakeFirst();

		const conversation = await trx
			.selectFrom(TABLES.Conversation)
			.innerJoin(`${TABLES.ConversationMessage} as reply`, (join) =>
				join
					.onRef('reply.conversation_id', '=', 'conversations.id')
					.on('reply.id', '=', input.replyId),
			)
			.innerJoin(
				`${TABLES.ConversationMessage} as prompt`,
				'prompt.id',
				'reply.reply_to_message_id',
			)
			.select([
				'conversations.id',
				'conversations.organization_id',
				'conversations.project_id',
				'reply.status as reply_status',
				'prompt.id as prompt_id',
				'prompt.sender_type as prompt_sender_type',
				'prompt.source_message_ids as prompt_source_ids',
			])
			.where('conversations.id', '=', input.conversationId)
			.forUpdate(['conversations', 'reply'])
			.executeTakeFirstOrThrow();

		if (!['running', 'pending'].includes(conversation.reply_status)) return false;

		const initial = conversation.prompt_sender_type === 'system';
		if (
			initial &&
			input.claimGeneration !== undefined &&
			(investigation?.status !== 'running' ||
				investigation.claim_generation !== input.claimGeneration)
		)
			return false;

		const revisions = await saveConversationRevisions(
			trx,
			conversation.id,
			input.replyId,
			input.artifacts,
		);

		let parts: ConversationPart[] = input.reply.content.parts.filter(
			(part) => part.type !== 'report' && part.type !== 'fix',
		);
		if (initial && revisions?.reportChanged && revisions.report) {
			const finalSource = input.reply.source_message_ids.at(-1);
			parts = parts.filter(
				(part) => part.type !== 'text' || part.source?.message_id !== finalSource,
			);

			parts = [
				...parts,
				{
					id: `${input.replyId}:report`,
					type: 'report',
					revision_id: revisions.report.id,
					fix_revision_id: revisions.fix?.id ?? null,
				},
			];
		} else if (revisions?.fixChanged && revisions.fix) {
			parts = [
				...parts,
				{ id: `${input.replyId}:fix`, type: 'fix', revision_id: revisions.fix.id },
			];
		}

		const completedAt = new Date();
		const replyError =
			input.reply.error ??
			(initial && input.status === 'completed' && !input.artifacts?.report
				? {
						name: 'InvestigationReportError',
						message: 'No valid investigation report was produced.',
					}
				: null);

		const status = replyError && input.status === 'completed' ? 'failed' : input.status;

		await trx
			.updateTable(TABLES.ConversationMessage)
			.set({
				model_id: input.reply.model_id,
				source_message_ids: input.reply.source_message_ids,
				content: toJsonb({ ...input.reply.content, parts }),
				error: replyError ? toJsonb(replyError) : null,
				status,
				completed_at: completedAt,
				updated_at: completedAt,
			})
			.where('id', '=', input.replyId)
			.execute();

		if (input.promptSourceId && !conversation.prompt_source_ids.includes(input.promptSourceId)) {
			await trx
				.updateTable(TABLES.ConversationMessage)
				.set({ source_message_ids: [input.promptSourceId], updated_at: completedAt })
				.where('id', '=', conversation.prompt_id)
				.execute();
		}

		await trx
			.updateTable(TABLES.Conversation)
			.set({ updated_at: completedAt })
			.where('id', '=', conversation.id)
			.execute();

		if (investigation && (initial || revisions?.reportChanged)) {
			await updateInvestigationFromTurn(
				trx,
				investigation.id,
				initial,
				status,
				input.artifacts?.report ??
					(revisions?.report?.kind === 'report' ? revisions.report.content.report : null),
			);
		}

		await recordConversationTurnUsage(trx, input, conversation, investigation, initial);
		return true;
	});
