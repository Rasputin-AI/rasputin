import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { ExecutionRecordingSessions } from '~db/services';
import {
	enqueueAlertDeployDetected,
	enqueueAlertRegression,
	enqueueAlertValidGroup,
	enqueueExpireExecutionRecordingSession,
	enqueueRecoverStaleInvestigation,
	enqueueRunInvestigation,
	enqueueTriageErrorGroup,
} from '~queues';
import { INVESTIGATION_STALE_MINUTES } from './detection/config/detection-config';
import {
	findUnalertedRegressionGroups,
	findUnalertedValidGroups,
} from './detection/triage/find-unalerted-groups';
import { enqueueOutstandingSandboxCleanup } from './sandbox-cleanup/enqueue-outstanding-sandbox-cleanup';

const staleMs = INVESTIGATION_STALE_MINUTES * 60 * 1000;

export const enqueueUnprocessedWork = async (contextId: string): Promise<void> => {
	// Pending Investigations
	const pending = await db
		.selectFrom(TABLES.Investigation)
		.select('id')
		.where('status', '=', 'pending')
		.execute();

	logger.info('Enqueueing pending investigations', contextId, { count: pending.length });
	for (const { id } of pending) {
		await enqueueRunInvestigation(id);
	}

	// Stale/Interrupted Investigation Setup
	const running = await db
		.selectFrom(TABLES.Investigation)
		.select(['id', 'claim_generation', 'started_at'])
		.where('status', '=', 'running')
		.where((eb) =>
			eb.exists(
				eb
					.selectFrom(`${TABLES.ConversationMessage} as reply`)
					.innerJoin(
						`${TABLES.ConversationMessage} as prompt`,
						'prompt.id',
						'reply.reply_to_message_id',
					)
					.select('reply.id')
					.whereRef('reply.conversation_id', '=', 'investigations.conversation_id')
					.where('reply.status', 'in', ['pending', 'running'])
					.where(sql<boolean>`cardinality(prompt.source_message_ids) = 0`),
			),
		)
		.execute();

	const now = Date.now();
	logger.info('Enqueueing recovery for interrupted investigation setup', contextId, {
		count: running.length,
	});
	for (const { id, claim_generation, started_at } of running) {
		const elapsed = started_at ? now - started_at.getTime() : staleMs;
		const delay = Math.max(0, staleMs - elapsed);
		await enqueueRecoverStaleInvestigation(id, claim_generation, delay);
	}

	// Untriaged Error Groups
	const untriaged = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'project_id'])
		.where('triaged_at', 'is', null)
		.execute();

	logger.info('Enqueueing untriaged error groups', contextId, { count: untriaged.length });
	for (const { id, project_id } of untriaged) {
		await enqueueTriageErrorGroup(id, project_id);
	}

	// Unalerted Valid Groups
	const unalertedValid = await findUnalertedValidGroups(contextId);
	logger.info('Enqueueing unalerted valid groups', contextId, { count: unalertedValid.length });
	for (const { id } of unalertedValid) {
		await enqueueAlertValidGroup(id);
	}

	// Unalerted Regression Groups
	const unalertedRegressions = await findUnalertedRegressionGroups(contextId);
	logger.info('Enqueueing unalerted regressions', contextId, {
		count: unalertedRegressions.length,
	});
	for (const { id } of unalertedRegressions) {
		await enqueueAlertRegression(id);
	}

	// Unalerted Deploys
	const unalertedDeploys = await db
		.selectFrom(TABLES.Deploy)
		.select('id')
		.where('notified_at', 'is', null)
		.execute();

	logger.info('Enqueueing unalerted deploys', contextId, { count: unalertedDeploys.length });
	for (const { id } of unalertedDeploys) {
		await enqueueAlertDeployDetected(id);
	}

	const activeRecordingSessions = await ExecutionRecordingSessions.listActiveExpiries(db);

	logger.info('Enqueueing execution recording session expiries', contextId, {
		count: activeRecordingSessions.length,
	});

	for (const session of activeRecordingSessions) {
		await enqueueExpireExecutionRecordingSession(
			session.id,
			session.expires_at.getTime() - Date.now(),
		);
	}

	await enqueueOutstandingSandboxCleanup(contextId);
};
