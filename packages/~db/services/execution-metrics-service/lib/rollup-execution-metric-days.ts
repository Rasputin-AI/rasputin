import { sql } from 'kysely';
import { MS_PER_DAY, SCALE_PLAN, TABLES } from '~core/constants';
import { db } from '../../..';
import { rollupExecutionMetricDay } from './rollup-execution-metric-day';

export const rollupExecutionMetricDays = async (now = new Date()): Promise<number> => {
	const today = Math.floor(now.getTime() / MS_PER_DAY) * MS_PER_DAY;
	const oldest = new Date(today - SCALE_PLAN.metricsDailyRetentionDays * MS_PER_DAY);
	const end = new Date(today - MS_PER_DAY);

	const rows = await db
		.selectFrom(`${TABLES.ExecutionMetrics1m} as metrics`)
		.leftJoin(`${TABLES.ExecutionMetricsRollupDay} as rollup`, (join) =>
			join.on((eb) =>
				eb(
					'rollup.bucket_start',
					'=',
					sql<Date>`date_trunc('day', ${eb.ref('metrics.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
				),
			),
		)
		.select((eb) =>
			sql<Date>`date_trunc('day', ${eb.ref('metrics.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`.as(
				'day',
			),
		)
		.where('metrics.bucket_start', '>=', oldest)
		.where('metrics.bucket_start', '<', end)
		.where((eb) =>
			eb.or([eb('rollup.raw_pruned', '=', false), eb('rollup.raw_pruned', 'is', null)]),
		)
		.distinct()
		.orderBy('day')
		.execute();

	let completed = 0;

	for (const { day } of rows) {
		const rolledUp = await db.transaction().execute((trx) => rollupExecutionMetricDay(trx, day));
		if (rolledUp) completed++;
	}

	await db.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('execution_metrics_retention'))`.execute(trx);

		await trx
			.deleteFrom(`${TABLES.ExecutionMetricsRollupDay} as day`)
			.where('day.bucket_start', '<', oldest)
			.where((eb) =>
				eb.not(
					eb.exists(
						eb
							.selectFrom(`${TABLES.ExecutionMetrics1m} as metrics`)
							.select('metrics.id')
							.whereRef('metrics.bucket_start', '>=', 'day.bucket_start')
							.where(
								'metrics.bucket_start',
								'<',
								sql<Date>`${eb.ref('day.bucket_start')} + interval '24 hours'`,
							),
					),
				),
			)
			.execute();
	});

	return completed;
};
