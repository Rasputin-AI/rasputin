import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { db } from '../../..';

export const listStaleExecutionMetricIds = async (input: {
	organizationIds: string[];
	cutoff: Date;
	archiveCutoff: Date;
	limit: number;
}): Promise<string[]> => {
	if (input.organizationIds.length === 0) return [];

	const rows = await db
		.selectFrom(TABLES.ExecutionMetrics1m)
		.innerJoin(TABLES.Project, 'project.id', 'execution_metrics_1m.project_id')
		.select('execution_metrics_1m.id')
		.where('project.organization_id', 'in', input.organizationIds)
		.where('execution_metrics_1m.bucket_start', '<', input.cutoff)
		.where((eb) =>
			eb.or([
				eb('execution_metrics_1m.bucket_start', '<', input.archiveCutoff),
				eb.exists(
					eb
						.selectFrom(`${TABLES.ExecutionMetricsRollupDay} as day`)
						.select('day.bucket_start')
						.where(
							'day.bucket_start',
							'=',
							sql<Date>`date_trunc('day', ${eb.ref('execution_metrics_1m.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
						),
				),
			]),
		)
		.orderBy('execution_metrics_1m.bucket_start', 'asc')
		.orderBy('execution_metrics_1m.id', 'asc')
		.limit(input.limit)
		.execute();

	return rows.map((row) => row.id);
};
