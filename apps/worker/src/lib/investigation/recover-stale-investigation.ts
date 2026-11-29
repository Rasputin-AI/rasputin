import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { Conversations, OrganizationUsage } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import { enqueueRunInvestigation } from '~queues';
import { MAX_INVESTIGATION_STALE_RETRIES } from '../detection/config/detection-config';
import { abandonUnstartedInvestigation } from './abandon-unstarted-investigation';
import { failInvestigation } from './fail-investigation';
import { investigationHasStartedBillableWork } from './investigation-has-started-billable-work';

export const recoverStaleInvestigation = async (
	investigationId: string,
	claimGeneration: number,
	contextId: string,
): Promise<void> => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.leftJoin(TABLES.Conversation, 'conversations.id', 'investigations.conversation_id')
		.select([
			'investigations.id',
			'investigations.organization_id',
			'investigations.conversation_id',
			'retry_count',
			'boxd_machine_id',
			'opencode_server_url',
			'opencode_session_id',
		])
		.where('investigations.id', '=', investigationId)
		.where('investigations.status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirst();

	if (!row) return;

	const turn = row.conversation_id ? await Conversations.loadTurn(row.conversation_id) : null;

	if (turn && row.boxd_machine_id && row.opencode_server_url && row.opencode_session_id) {
		const client = await OpenCodeClient.create(row.boxd_machine_id, row.opencode_server_url);

		// A stopped worker is normal after launch. Never requeue or abort accepted native work.
		const accepted = await client.getMessage(
			row.opencode_session_id,
			OpenCodeClient.getPromptId(turn.prompt),
		);

		if (accepted) {
			await OpenCodeClient.startTurn(
				{
					conversationId: row.conversation_id!,
					machineId: row.boxd_machine_id,
					sessionId: row.opencode_session_id,
					client,
				},
				turn,
			);

			return;
		}
	}

	const started = await investigationHasStartedBillableWork(row.id);
	if (!started) {
		const gate = await OrganizationUsage.assertCanStartAiWork(row.organization_id, contextId);
		if (!gate.ok) {
			await abandonUnstartedInvestigation(row.id, claimGeneration, contextId);
			return;
		}
	}

	if (row.retry_count >= MAX_INVESTIGATION_STALE_RETRIES) {
		await failInvestigation(
			row.id,
			'The investigation workspace could not be prepared.',
			contextId,
			claimGeneration,
		);

		return;
	}

	const updated = await db
		.updateTable(TABLES.Investigation)
		.set({
			status: 'pending',
			started_at: null,
			retry_count: sql`${sql.ref('investigations.retry_count')} + 1`,
			claim_generation: sql`${sql.ref('investigations.claim_generation')} + 1`,
		})
		.where('id', '=', row.id)
		.where('status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirst();

	if (!Number(updated.numUpdatedRows)) return;

	logger.info('Retrying interrupted investigation setup', contextId, { investigationId });
	await enqueueRunInvestigation(row.id);
};
