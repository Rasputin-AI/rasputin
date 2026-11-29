import { TABLES } from '~core/constants';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';

export const deleteExpiredMetricBatches = async (
	executor: FunctionMetricsExecutor,
	input: { keys: readonly { project_id: string; producer_id: string; batch_id: string }[] },
): Promise<number> => {
	if (input.keys.length === 0) return 0;

	let deleted = 0;
	for (const key of input.keys) {
		const result = await executor
			.deleteFrom(TABLES.MetricBatch)
			.where('project_id', '=', key.project_id)
			.where('producer_id', '=', key.producer_id)
			.where('batch_id', '=', key.batch_id)
			.executeTakeFirst();

		deleted += Number(result.numDeletedRows ?? 0);
	}

	return deleted;
};
