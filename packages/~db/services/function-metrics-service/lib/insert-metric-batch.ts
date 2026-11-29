import { TABLES } from '~core/constants';
import type { FunctionMetricsCoverage } from '~core/lib/function-metrics/function-metrics-wire';
import { toJsonb } from '../../../helpers';
import type { Environment } from '../../../schemas/schema-primitives';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';

export const insertMetricBatch = async (
	executor: FunctionMetricsExecutor,
	input: {
		projectId: string;
		producerId: string;
		batchId: string;
		environment: Environment;
		digest: string;
		coverage: FunctionMetricsCoverage;
		receivedAt?: Date;
	},
): Promise<'inserted' | 'duplicate' | 'conflict'> => {
	const inserted = await executor
		.insertInto(TABLES.MetricBatch)
		.values({
			project_id: input.projectId,
			producer_id: input.producerId,
			batch_id: input.batchId,
			environment: input.environment,
			digest: input.digest,
			coverage: toJsonb(input.coverage),
			received_at: input.receivedAt ?? new Date(),
		})
		.onConflict((conflict) =>
			conflict.columns(['project_id', 'producer_id', 'batch_id']).doNothing(),
		)
		.returning(['digest'])
		.executeTakeFirst();

	if (inserted) return 'inserted';

	const existing = await executor
		.selectFrom(TABLES.MetricBatch)
		.select('digest')
		.where('project_id', '=', input.projectId)
		.where('producer_id', '=', input.producerId)
		.where('batch_id', '=', input.batchId)
		.executeTakeFirstOrThrow();

	return existing.digest === input.digest ? 'duplicate' : 'conflict';
};
