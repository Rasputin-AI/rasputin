import { sql, type Transaction } from 'kysely';
import { FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT, MS_PER_DAY, TABLES } from '~core/constants';
import type { DB } from '../../..';
import {
	applyOrganizationStorageDeltas,
	dailyMetricBytesByOrganization,
} from '../../organization-usage-service/lib/daily-metric-bytes-by-organization';

export const rollupFunctionMetricDay = async (
	trx: Transaction<DB>,
	day: Date,
): Promise<boolean> => {
	if (day.getTime() % MS_PER_DAY !== 0) throw new Error('Expected a UTC day');

	const end = new Date(day.getTime() + MS_PER_DAY);

	await sql`SELECT pg_advisory_xact_lock(hashtext('function_metrics_retention'))`.execute(trx);

	const existing = await trx
		.selectFrom(TABLES.FunctionMetricsRollupDay)
		.select('raw_pruned')
		.where('bucket_start', '=', day)
		.executeTakeFirst();

	if (existing?.raw_pruned) return false;

	const bytesBefore = await dailyMetricBytesByOrganization(trx, TABLES.FunctionMetricsDaily, day);

	await trx.deleteFrom(TABLES.FunctionMetricsDaily).where('bucket_start', '=', day).execute();

	const dimensions = [
		'project_id',
		'environment',
		'function_id',
		'execution_type_id',
		'measurement_format',
	] as const;

	await trx
		.with(
			(cte) => cte('minutes').materialized(),
			(db) =>
				db
					.selectFrom(TABLES.FunctionMetrics1m)
					.selectAll()
					.where('bucket_start', '>=', day)
					.where('bucket_start', '<', end),
		)
		.with('totals', (db) =>
			db
				.selectFrom('minutes')
				.select(dimensions)
				.select((eb) => [
					eb.fn.min<Date>('bucket_start').as('first_observed_at'),
					eb.fn.max<Date>('bucket_start').as('last_observed_at'),
					eb.cast<string>(eb.fn.sum('started_calls'), 'bigint').as('started_calls'),
					eb.cast<string>(eb.fn.sum('completed_calls'), 'bigint').as('completed_calls'),
					eb.cast<string>(eb.fn.sum('failed_calls'), 'bigint').as('failed_calls'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'bigint').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
					eb.fn.min<number | null>('duration_sample_min_us').as('duration_sample_min_us'),
					eb.fn.max<number | null>('duration_sample_max_us').as('duration_sample_max_us'),
					eb.cast<string>(eb.fn.sum('invalid_timing_count'), 'bigint').as('invalid_timing_count'),
				])
				.groupBy(dimensions),
		)
		.with('cells', (db) =>
			db
				.selectFrom('minutes')
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
					unnest(${eb.ref('minutes.duration_histogram')}) WITH ORDINALITY
				`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select([...dimensions, 'cell.ordinality'])
				.select((eb) => eb.cast<string>(eb.fn.sum('cell.count'), 'bigint').as('count'))
				.where('cell.count', '>', '0')
				.groupBy([...dimensions, 'cell.ordinality']),
		)
		.with('histograms', (db) =>
			db
				.selectFrom('cells')
				.select(dimensions)
				.select((eb) =>
					eb.fn
						.agg<Record<string, string>>('jsonb_object_agg', [
							'ordinality',
							eb.cast<string>('count', 'text'),
						])
						.as('histogram'),
				)
				.groupBy(dimensions),
		)
		.insertInto(TABLES.FunctionMetricsDaily)
		.columns([
			...dimensions,
			'bucket_start',
			'first_observed_at',
			'last_observed_at',
			'started_calls',
			'completed_calls',
			'failed_calls',
			'duration_sample_count',
			'duration_sample_sum_us',
			'duration_sample_min_us',
			'duration_sample_max_us',
			'duration_histogram',
			'invalid_timing_count',
		])
		.expression((db) =>
			db
				.selectFrom('totals')
				.leftJoin('histograms', (join) =>
					join
						.onRef('histograms.project_id', '=', 'totals.project_id')
						.onRef('histograms.environment', '=', 'totals.environment')
						.onRef('histograms.function_id', '=', 'totals.function_id')
						.onRef('histograms.execution_type_id', '=', 'totals.execution_type_id')
						.onRef('histograms.measurement_format', '=', 'totals.measurement_format'),
				)
				.select([
					'totals.project_id',
					'totals.environment',
					'totals.function_id',
					'totals.execution_type_id',
					'totals.measurement_format',
				])
				.select((eb) => eb.val(day).as('bucket_start'))
				.select([
					'totals.first_observed_at',
					'totals.last_observed_at',
					'totals.started_calls',
					'totals.completed_calls',
					'totals.failed_calls',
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
		await dailyMetricBytesByOrganization(trx, TABLES.FunctionMetricsDaily, day),
	);

	await trx
		.insertInto(TABLES.FunctionMetricsRollupDay)
		.values({ bucket_start: day })
		.onConflict((conflict) =>
			conflict.column('bucket_start').doUpdateSet({ rolled_up_at: new Date() }),
		)
		.execute();

	return true;
};
