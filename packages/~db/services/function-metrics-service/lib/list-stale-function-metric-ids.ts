import { type Kysely, sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

type Executor = Kysely<DB> | Transaction<DB>;

export const listStaleFunctionMetricIds = async (
	executor: Executor,
	input: { organizationIds: string[]; cutoff: Date; archiveCutoff: Date; limit: number },
): Promise<string[]> => {
	if (input.organizationIds.length === 0) return [];

	const rows = await executor
		.selectFrom(TABLES.FunctionMetrics1m)
		.innerJoin(TABLES.Project, 'project.id', 'function_metrics_1m.project_id')
		.select('function_metrics_1m.id')
		.where('project.organization_id', 'in', input.organizationIds)
		.where('function_metrics_1m.bucket_start', '<', input.cutoff)
		.where((eb) =>
			eb.or([
				eb('function_metrics_1m.bucket_start', '<', input.archiveCutoff),
				eb.exists(
					eb
						.selectFrom(`${TABLES.FunctionMetricsRollupDay} as day`)
						.select('day.bucket_start')
						.where(
							'day.bucket_start',
							'=',
							sql<Date>`date_trunc('day', ${eb.ref('function_metrics_1m.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
						),
				),
			]),
		)
		.orderBy('function_metrics_1m.bucket_start', 'asc')
		.orderBy('function_metrics_1m.id', 'asc')
		.limit(input.limit)
		.execute();

	return rows.map((row) => row.id);
};
