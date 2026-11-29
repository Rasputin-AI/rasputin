import { FUNCTION_METRICS_RECEIPT_RETENTION_MS } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { FunctionMetrics, OrganizationUsage } from '~db/services';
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

export const pruneFunctionMetricsRetention = async (
	contextId: string,
	now = new Date(),
): Promise<void> => {
	logger.debug('Pruning function metrics retention', contextId);

	const daysRolledUp = await FunctionMetrics.rollupDays(now);
	const buckets = await db
		.transaction()
		.execute((trx) => OrganizationUsage.loadMetricsRetentionBuckets(trx, now));

	let metricsDeleted = 0;
	let dailyDeleted = 0;
	for (const bucket of buckets) {
		metricsDeleted += await deleteStaleBatch(
			() =>
				FunctionMetrics.listStaleMetricIds(db, {
					organizationIds: bucket.organizationIds,
					cutoff: bucket.cutoff,
					archiveCutoff: bucket.archiveCutoff,
					limit: PRUNE_FUNCTION_METRICS_BATCH_LIMIT,
				}),
			(ids) => FunctionMetrics.deleteStaleMetrics(db, { ids, archiveCutoff: bucket.archiveCutoff }),
		);
		dailyDeleted += await FunctionMetrics.deleteStaleDays({
			organizationIds: bucket.organizationIds,
			archiveCutoff: bucket.archiveCutoff,
		});
	}

	const receiptCutoff = new Date(now.getTime() - FUNCTION_METRICS_RECEIPT_RETENTION_MS);
	const receiptsDeleted = await deleteStaleBatch(
		() =>
			FunctionMetrics.listExpiredBatchKeys(db, {
				cutoff: receiptCutoff,
				limit: PRUNE_FUNCTION_METRICS_BATCH_LIMIT,
			}),
		(keys) => FunctionMetrics.deleteExpiredBatches(db, { keys }),
	);

	logger.info('Pruned function metrics retention', contextId, {
		daysRolledUp,
		metricsDeleted,
		dailyDeleted,
		receiptsDeleted,
	});
};
