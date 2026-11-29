import { sql } from 'kysely';
import { MS_PER_DAY, SCALE_PLAN, TABLES } from '~core/constants';
import { db } from '../../..';
import { rollupFunctionMetricDay } from './rollup-function-metric-day';

export const rollupFunctionMetricDays = async (now = new Date()): Promise<number> => {
	const today = Math.floor(now.getTime() / MS_PER_DAY) * MS_PER_DAY;
	const oldest = new Date(today - SCALE_PLAN.metricsDailyRetentionDays * MS_PER_DAY);
	// Leave a full day for delayed batches and clock differences before finalizing.
	const end = new Date(today - MS_PER_DAY);

	const rows = await db
		.selectFrom(`${TABLES.FunctionMetrics1m} as metrics`)
		.leftJoin(`${TABLES.FunctionMetricsRollupDay} as rollup`, (join) =>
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
		const rolledUp = await db.transaction().execute((trx) => rollupFunctionMetricDay(trx, day));

		if (rolledUp) completed++;
	}

	await db.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('function_metrics_retention'))`.execute(trx);

		// Keep checkpoints for as long as raw input remains, even outside retained history.
		await trx
			.deleteFrom(`${TABLES.FunctionMetricsRollupDay} as day`)
			.where('day.bucket_start', '<', oldest)
			.where((eb) =>
				eb.not(
					eb.exists(
						eb
							.selectFrom(`${TABLES.FunctionMetrics1m} as metrics`)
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
