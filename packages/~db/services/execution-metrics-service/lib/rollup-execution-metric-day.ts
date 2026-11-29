import { sql, type Transaction } from 'kysely';
import { FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT, MS_PER_DAY, TABLES } from '~core/constants';
import type { DB } from '../../..';
import {
	applyOrganizationStorageDeltas,
	dailyMetricBytesByOrganization,
} from '../../organization-usage-service/lib/daily-metric-bytes-by-organization';

export const rollupExecutionMetricDay = async (
	trx: Transaction<DB>,
	day: Date,
): Promise<boolean> => {
	if (day.getTime() % MS_PER_DAY !== 0) throw new Error('Expected a UTC day');

	const end = new Date(day.getTime() + MS_PER_DAY);

	await sql`SELECT pg_advisory_xact_lock(hashtext('execution_metrics_retention'))`.execute(trx);

	const existing = await trx
		.selectFrom(TABLES.ExecutionMetricsRollupDay)
		.select('raw_pruned')
		.where('bucket_start', '=', day)
		.executeTakeFirst();

	if (existing?.raw_pruned) return false;

	const bytesBefore = await dailyMetricBytesByOrganization(trx, TABLES.ExecutionMetricsDaily, day);

	await trx.deleteFrom(TABLES.ExecutionMetricsDaily).where('bucket_start', '=', day).execute();

	const metricDimensions = [
		'project_id',
		'environment',
		'release',
		'execution_type_id',
		'measurement_format',
	] as const;

	await trx
		.with(
			(cte) => cte('minutes').materialized(),
			(database) =>
				database
					.selectFrom(TABLES.ExecutionMetrics1m)
					.selectAll()
					.where('bucket_start', '>=', day)
					.where('bucket_start', '<', end),
		)
		.with('totals', (database) =>
			database
				.selectFrom('minutes')
				.select(metricDimensions)
				.select((eb) => [
					eb.fn.min<Date>('bucket_start').as('first_observed_at'),
					eb.fn.max<Date>('bucket_start').as('last_observed_at'),
					eb.cast<string>(eb.fn.sum('started_executions'), 'bigint').as('started_executions'),
					eb.cast<string>(eb.fn.sum('completed_executions'), 'bigint').as('completed_executions'),
					eb.cast<string>(eb.fn.sum('failed_executions'), 'bigint').as('failed_executions'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'bigint').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
					eb.fn.min<number | null>('duration_sample_min_us').as('duration_sample_min_us'),
					eb.fn.max<number | null>('duration_sample_max_us').as('duration_sample_max_us'),
					eb.cast<string>(eb.fn.sum('invalid_timing_count'), 'bigint').as('invalid_timing_count'),
				])
				.groupBy(metricDimensions),
		)
		.with('cells', (database) =>
			database
				.selectFrom('minutes')
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
					unnest(${eb.ref('minutes.duration_histogram')}) WITH ORDINALITY
				`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select([...metricDimensions, 'cell.ordinality'])
				.select((eb) => eb.cast<string>(eb.fn.sum('cell.count'), 'bigint').as('count'))
				.where('cell.count', '>', '0')
				.groupBy([...metricDimensions, 'cell.ordinality']),
		)
		.with('histograms', (database) =>
			database
				.selectFrom('cells')
				.select(metricDimensions)
				.select((eb) =>
					eb.fn
						.agg<Record<string, string>>('jsonb_object_agg', [
							'ordinality',
							eb.cast<string>('count', 'text'),
						])
						.as('histogram'),
				)
				.groupBy(metricDimensions),
		)
		.insertInto(TABLES.ExecutionMetricsDaily)
		.columns([
			...metricDimensions,
			'bucket_start',
			'first_observed_at',
			'last_observed_at',
			'started_executions',
			'completed_executions',
			'failed_executions',
			'duration_sample_count',
			'duration_sample_sum_us',
			'duration_sample_min_us',
			'duration_sample_max_us',
			'duration_histogram',
			'invalid_timing_count',
		])
		.expression((database) =>
			database
				.selectFrom('totals')
				.leftJoin('histograms', (join) =>
					join
						.onRef('histograms.project_id', '=', 'totals.project_id')
						.onRef('histograms.environment', '=', 'totals.environment')
						.onRef('histograms.release', '=', 'totals.release')
						.onRef('histograms.execution_type_id', '=', 'totals.execution_type_id')
						.onRef('histograms.measurement_format', '=', 'totals.measurement_format'),
				)
				.select([
					'totals.project_id',
					'totals.environment',
					'totals.release',
					'totals.execution_type_id',
					'totals.measurement_format',
				])
				.select((eb) => eb.val(day).as('bucket_start'))
				.select([
					'totals.first_observed_at',
					'totals.last_observed_at',
					'totals.started_executions',
					'totals.completed_executions',
					'totals.failed_executions',
					'totals.duration_sample_count',
					'totals.duration_sample_sum_us',
					'totals.duration_sample_min_us',
					'totals.duration_sample_max_us',
				])
				.select((eb) =>
					sql<string[]>`
					CASE WHEN ${eb.ref('totals.duration_sample_count')} = 0 THEN '{}'::bigint[] ELSE ARRAY(
						SELECT coalesce((${eb.ref('histograms.histogram')} ->> cell::text)::bigint, 0::bigint)
						FROM generate_series(1, ${FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT}) AS cell ORDER BY cell
					) END
				`.as('duration_histogram'),
				)
				.select('totals.invalid_timing_count'),
		)
		.execute();

	await applyOrganizationStorageDeltas(
		trx,
		bytesBefore,
		await dailyMetricBytesByOrganization(trx, TABLES.ExecutionMetricsDaily, day),
	);

	await trx
		.insertInto(TABLES.ExecutionMetricsRollupDay)
		.values({ bucket_start: day })
		.onConflict((conflict) =>
			conflict.column('bucket_start').doUpdateSet({ rolled_up_at: new Date() }),
		)
		.execute();

	return true;
};
