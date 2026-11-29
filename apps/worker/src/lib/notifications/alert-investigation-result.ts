import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { Conversations } from '~db/services';
import { Boxd } from '~integrations/server';
import { notifyInvestigationCompleted, notifyInvestigationFailed } from './notify-investigation';

export const alertInvestigationResult = async (conversationId: string, contextId: string) => {
	const investigation = await db
		.selectFrom(TABLES.Investigation)
		.leftJoin(TABLES.Conversation, 'conversations.id', 'investigations.conversation_id')
		.select(['investigations.id', 'investigations.status', 'conversations.boxd_machine_id'])
		.where('investigations.conversation_id', '=', conversationId)
		.executeTakeFirst();

	if (!investigation) return;

	if (
		investigation.boxd_machine_id &&
		(investigation.status === 'completed' || investigation.status === 'failed')
	) {
		const active = await Conversations.loadTurn(conversationId);
		if (!active || !['pending', 'running'].includes(active.reply.status)) {
			try {
				await Boxd.hibernateMachine(investigation.boxd_machine_id);
			} catch (error) {
				logger.error('Failed to hibernate investigation machine', contextId, {
					machineId: investigation.boxd_machine_id,
					error: error instanceof Error ? error.message : String(error),
				});
			}
		}
	}

	if (investigation.status === 'completed')
		await notifyInvestigationCompleted(investigation.id, contextId);
	else if (investigation.status === 'failed')
		await notifyInvestigationFailed(investigation.id, contextId);
};
