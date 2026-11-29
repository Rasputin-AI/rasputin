import { logger } from '~core/logger';
import { db } from '~db';
import { ExecutionMetrics, OrganizationUsage } from '~db/services';
import { PRUNE_FUNCTION_METRICS_BATCH_LIMIT } from './retention-config';

const deleteStaleBatch = async <Id>(
	selectIds: () => Promise<Id[]>,
	deleteIds: (ids: Id[]) => Promise<number>,
): Promise<number> => {
	let deleted = 0;

	for (;;) {
		const ids = await selectIds();
		if (ids.length === 0) break;
		deleted += await deleteIds(ids);
		if (ids.length < PRUNE_FUNCTION_METRICS_BATCH_LIMIT) break;
	}

	return deleted;
};

export const pruneExecutionMetricsRetention = async (
	contextId: string,
	now = new Date(),
): Promise<void> => {
	logger.debug('Pruning execution metrics retention', contextId);

	const daysRolledUp = await ExecutionMetrics.rollupDays(now);
	const buckets = await db
		.transaction()
		.execute((trx) => OrganizationUsage.loadMetricsRetentionBuckets(trx, now));

	let metricsDeleted = 0;
	let dailyDeleted = 0;
	for (const bucket of buckets) {
		metricsDeleted += await deleteStaleBatch(
			() =>
				ExecutionMetrics.listStaleMetricIds({
					organizationIds: bucket.organizationIds,
					cutoff: bucket.cutoff,
					archiveCutoff: bucket.archiveCutoff,
					limit: PRUNE_FUNCTION_METRICS_BATCH_LIMIT,
				}),
			(ids) => ExecutionMetrics.deleteStaleMetrics({ ids, archiveCutoff: bucket.archiveCutoff }),
		);
		dailyDeleted += await ExecutionMetrics.deleteStaleDays({
			organizationIds: bucket.organizationIds,
			archiveCutoff: bucket.archiveCutoff,
		});
	}

	logger.info('Pruned execution metrics retention', contextId, {
		daysRolledUp,
		metricsDeleted,
		dailyDeleted,
	});
};
