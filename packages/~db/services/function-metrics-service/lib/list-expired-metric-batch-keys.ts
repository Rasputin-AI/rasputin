import { TABLES } from '~core/constants';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';

export const listExpiredMetricBatchKeys = async (
	executor: FunctionMetricsExecutor,
	input: { cutoff: Date; limit: number },
): Promise<Array<{ project_id: string; producer_id: string; batch_id: string }>> => {
	return executor
		.selectFrom(TABLES.MetricBatch)
		.select(['project_id', 'producer_id', 'batch_id'])
		.where('received_at', '<', input.cutoff)
		.orderBy('received_at', 'asc')
		.limit(input.limit)
		.execute();
};
