import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { FunctionListRange } from '~core/data-types';
import type { Environment } from '../../../schemas/schema-primitives';
import type { DB } from '../../../types';
import { functionMetricSource } from './function-metric-source';

type GetFunctionHistoryInput = {
	projectId: string;
	environment: Environment;
	range: FunctionListRange;
	logicalKey: string;
	release?: string;
	executionTypeId?: string;
	from: Date;
	to: Date;
	bucketMinutes: number;
};

export const getFunctionHistory = async (database: Kysely<DB>, input: GetFunctionHistoryInput) => {
	const { logicalKey, release, bucketMinutes, from } = input;

	let metrics = database
		.selectFrom(functionMetricSource(database, input).as('metrics'))
		.innerJoin(`${TABLES.Function} as fn`, (join) =>
			join
				.onRef('fn.id', '=', 'metrics.function_id')
				.onRef('fn.project_id', '=', 'metrics.project_id'),
		)
		.selectAll('metrics')
		.select('fn.release')
		.select((eb) =>
			sql<Date>`date_bin(${`${bucketMinutes} minutes`}::interval, ${eb.ref('metrics.bucket_start')}, ${from}::timestamptz)`.as(
				'output_bucket',
			),
		)
		.where('fn.logical_key', '=', logicalKey)
		.where('fn.identity_kind', '=', release ? 'release_scoped' : 'stable');

	if (release) metrics = metrics.where('fn.release', '=', release);

	return database
		.with(
			(cte) => cte('metrics').materialized(),
			() => metrics,
		)
		.with('counters', (db) =>
			db
				.selectFrom('metrics')
				.select('output_bucket as bucket_start')
				.select((eb) => [
					eb.cast<string>(eb.fn.sum('started_calls'), 'text').as('started_calls'),
					eb.cast<string>(eb.fn.sum('completed_calls'), 'text').as('completed_calls'),
					eb.cast<string>(eb.fn.sum('failed_calls'), 'text').as('failed_calls'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'text').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
					eb.fn
						.agg<string[]>('array_agg', ['release'])
						.distinct()
						.orderBy('release')
						.as('releases'),
				])
				.groupBy('output_bucket'),
		)
		.with('histogram_cells', (db) =>
			db
				.selectFrom('metrics')
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
				unnest(${eb.ref('metrics.duration_histogram')}) WITH ORDINALITY
			`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select('output_bucket')
				.select((eb) => [
					eb(eb.cast<number>('cell.ordinality', 'integer'), '-', 1).as('index'),
					eb.cast<string>(eb.fn.sum('cell.count'), 'text').as('count'),
				])
				.where('cell.count', '>', '0')
				.groupBy(['output_bucket', 'cell.ordinality']),
		)
		.with('histograms', (db) =>
			db
				.selectFrom('histogram_cells')
				.select('output_bucket')
				.select((eb) =>
					eb.fn.agg<Record<string, string>>('jsonb_object_agg', ['index', 'count']).as('histogram'),
				)
				.groupBy('output_bucket'),
		)
		.selectFrom('counters')
		.leftJoin('histograms', 'histograms.output_bucket', 'counters.bucket_start')
		.selectAll('counters')
		.select('histograms.histogram')
		.orderBy('counters.bucket_start')
		.execute();
};
