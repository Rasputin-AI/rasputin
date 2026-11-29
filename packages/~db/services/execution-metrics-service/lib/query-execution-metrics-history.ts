import { sql } from 'kysely';
import type { ExecutionMetricHistoryBucket } from '~core/data-types';
import { db } from '../../..';
import { executionMetricSource } from './execution-metric-source';
import { executionMetricTotalsFromRow } from './execution-metric-totals-from-row';
import {
	type QueryExecutionMetricsInput,
	resolveExecutionMetricsWindow,
} from './resolve-execution-metrics-window';
import { summarizeExecutionMetrics } from './summarize-execution-metrics';

export const queryExecutionMetricsHistory = async (
	input: QueryExecutionMetricsInput,
): Promise<ExecutionMetricHistoryBucket[] | null> => {
	const window = await resolveExecutionMetricsWindow(input);
	if (!window) return null;

	const { from, to, bucketMinutes } = window;
	const minutes = (to.getTime() - from.getTime()) / 60_000;
	const source = executionMetricSource({ ...input, from, to });

	const rows = await db
		.with(
			(cte) => cte('metrics').materialized(),
			() =>
				db
					.selectFrom(source.as('metrics'))
					.selectAll('metrics')
					.select((eb) =>
						sql<Date>`date_bin(${`${bucketMinutes} minutes`}::interval, ${eb.ref('metrics.bucket_start')}, ${from}::timestamptz)`.as(
							'output_bucket',
						),
					),
		)
		.with('counters', (database) =>
			database
				.selectFrom('metrics')
				.select('output_bucket as bucket_start')
				.select((eb) => [
					eb.cast<string>(eb.fn.sum('started_executions'), 'text').as('started_executions'),
					eb.cast<string>(eb.fn.sum('completed_executions'), 'text').as('completed_executions'),
					eb.cast<string>(eb.fn.sum('failed_executions'), 'text').as('failed_executions'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'text').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
				])
				.groupBy('output_bucket'),
		)
		.with('histogram_cells', (database) =>
			database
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
		.with('histograms', (database) =>
			database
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

	const byTime = new Map(
		rows.flatMap((row) => {
			const totals = executionMetricTotalsFromRow(row);
			return totals ? [[row.bucket_start.getTime(), totals] as const] : [];
		}),
	);
	const bucketMs = bucketMinutes * 60_000;

	return Array.from({ length: Math.ceil(minutes / bucketMinutes) }, (_, index) => {
		const start = new Date(from.getTime() + index * bucketMs);
		const totals = byTime.get(start.getTime());
		return {
			from: start,
			to: new Date(Math.min(start.getTime() + bucketMs, to.getTime())),
			...summarizeExecutionMetrics(totals ? [totals] : []),
		};
	});
};
