import {
	EXECUTION_RECORDING_REAP_LIMIT,
	EXECUTION_TYPE_RETENTION_MS,
	SDK_INSTANCE_RETENTION_MS,
	TABLES,
} from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import {
	ExecutionRecordingActivations,
	ExecutionRecordingSessions,
	ExecutionRecordings,
	ExecutionTypes,
} from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { PRUNE_EXECUTION_RECORDING_BATCH_LIMIT } from './retention-config';

const deleteStaleBatch = async <Id>(
	limit: number,
	selectIds: () => Promise<Id[]>,
	deleteIds: (ids: Id[]) => Promise<number>,
): Promise<number> => {
	let deleted = 0;

	for (;;) {
		const ids = await selectIds();
		if (ids.length === 0) break;
		deleted += await deleteIds(ids);
		if (ids.length < limit) break;
	}

	return deleted;
};

export const pruneExecutionRecordingRetention = async (
	contextId: string,
	now = new Date(),
): Promise<void> => {
	logger.debug('Pruning execution recording retention', contextId);

	const expiredScopes = await ExecutionRecordingSessions.expireElapsed(db, { now });
	for (const scope of expiredScopes) {
		await bumpExecutionRecordingPolicy(scope.projectId, scope.environment);
	}

	const recordingsDeleted = await deleteStaleBatch(
		EXECUTION_RECORDING_REAP_LIMIT,
		() =>
			db.transaction().execute((trx) =>
				ExecutionRecordings.listStaleIds(trx, {
					now,
					limit: EXECUTION_RECORDING_REAP_LIMIT,
				}),
			),
		(ids) => ExecutionRecordings.deleteStale(db, { ids }),
	);

	const activationsDeleted = await deleteStaleBatch(
		PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
		() =>
			ExecutionRecordingActivations.listExpiredKeys(db, {
				now,
				limit: PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
			}),
		async (rows) => {
			let deleted = 0;
			for (const row of rows) {
				deleted += await ExecutionRecordingActivations.deleteExpired(db, {
					projectId: row.project_id,
					environment: row.environment,
					executionKey: row.execution_key,
					now,
				});
			}
			return deleted;
		},
	);

	const instanceCutoff = new Date(now.getTime() - SDK_INSTANCE_RETENTION_MS);
	const instancesDeleted = await deleteStaleBatch(
		PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
		async () => {
			const rows = await db
				.selectFrom(TABLES.SdkInstance)
				.select(['project_id', 'instance_id'])
				.where('last_seen_at', '<', instanceCutoff)
				.orderBy('last_seen_at', 'asc')
				.limit(PRUNE_EXECUTION_RECORDING_BATCH_LIMIT)
				.execute();
			return rows;
		},
		async (rows) => {
			let deleted = 0;
			for (const row of rows) {
				const result = await db
					.deleteFrom(TABLES.SdkInstance)
					.where('project_id', '=', row.project_id)
					.where('instance_id', '=', row.instance_id)
					.where('last_seen_at', '<', instanceCutoff)
					.executeTakeFirst();
				deleted += Number(result.numDeletedRows ?? 0);
			}
			return deleted;
		},
	);

	const sessionsDeleted = await deleteStaleBatch(
		PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
		() =>
			db.transaction().execute((trx) =>
				ExecutionRecordingSessions.listEndedIds(trx, {
					now,
					limit: PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
				}),
			),
		(ids) => ExecutionRecordingSessions.deleteEnded(db, { ids }),
	);

	const typeCutoff = new Date(now.getTime() - EXECUTION_TYPE_RETENTION_MS);
	let typesDeleted = 0;
	for (;;) {
		const deleted = await ExecutionTypes.deleteStale(db, {
			cutoff: typeCutoff,
			limit: PRUNE_EXECUTION_RECORDING_BATCH_LIMIT,
		});
		typesDeleted += deleted;
		if (deleted < PRUNE_EXECUTION_RECORDING_BATCH_LIMIT) break;
	}

	logger.info('Pruned execution recording retention', contextId, {
		recordingsDeleted,
		activationsDeleted,
		instancesDeleted,
		sessionsDeleted,
		typesDeleted,
	});
};
