import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { ConversationArtifacts } from '../../../schemas';
import { saveConversationRevisions } from './save-conversation-revisions';
import { updateInvestigationFromTurn } from './update-investigation-from-turn';

export const saveConversationArtifacts = async (
	conversationId: string,
	artifacts: ConversationArtifacts,
) =>
	db.transaction().execute(async (trx) => {
		const investigation = await trx
			.selectFrom(TABLES.Investigation)
			.select('id')
			.where('conversation_id', '=', conversationId)
			.forUpdate()
			.executeTakeFirst();

		await trx
			.selectFrom(TABLES.Conversation)
			.select('id')
			.where('id', '=', conversationId)
			.forUpdate()
			.executeTakeFirstOrThrow();

		const reply = await trx
			.selectFrom(TABLES.ConversationMessage)
			.select(['id', 'status'])
			.where('conversation_id', '=', conversationId)
			.where('role', '=', 'assistant')
			.where('sender_type', '=', 'agent')
			.orderBy('position', 'desc')
			.executeTakeFirst();

		if (!reply) {
			if (artifacts.report || artifacts.fix.patch) {
				throw new Error('Workspace outputs have no conversation turn to attach to.');
			}
			return;
		}

		if (reply.status === 'pending' || reply.status === 'running') {
			throw new Error('The conversation turn must be saved before deleting its workspace.');
		}

		const revisions = await saveConversationRevisions(trx, conversationId, reply.id, artifacts);

		if (investigation && revisions?.reportChanged) {
			await updateInvestigationFromTurn(
				trx,
				investigation.id,
				false,
				'completed',
				artifacts.report,
			);
		}
	});
