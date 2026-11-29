import { sql } from 'kysely';
import type { ExecutionMetricSummary } from '~core/data-types';
import { db } from '../../..';
import { executionMetricSource } from './execution-metric-source';
import { executionMetricTotalsFromRow } from './execution-metric-totals-from-row';
import {
	type QueryExecutionMetricsInput,
	resolveExecutionMetricsWindow,
} from './resolve-execution-metrics-window';
import { summarizeExecutionMetrics } from './summarize-execution-metrics';

export const queryExecutionMetricsSummary = async (
	input: QueryExecutionMetricsInput,
): Promise<ExecutionMetricSummary | null> => {
	const window = await resolveExecutionMetricsWindow(input);
	if (!window) return null;

	const row = await db
		.with(
			(cte) => cte('metrics').materialized(),
			() => executionMetricSource({ ...input, from: window.from, to: window.to }),
		)
		.with('counters', (database) =>
			database
				.selectFrom('metrics')
				.select((eb) => [
					eb.cast<string>(eb.fn.sum('started_executions'), 'text').as('started_executions'),
					eb.cast<string>(eb.fn.sum('completed_executions'), 'text').as('completed_executions'),
					eb.cast<string>(eb.fn.sum('failed_executions'), 'text').as('failed_executions'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'text').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
				]),
		)
		.with('histogram_cells', (database) =>
			database
				.selectFrom('metrics')
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
					unnest(${eb.ref('metrics.duration_histogram')}) WITH ORDINALITY
				`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select((eb) => [
					eb(eb.cast<number>('cell.ordinality', 'integer'), '-', 1).as('index'),
					eb.cast<string>(eb.fn.sum('cell.count'), 'text').as('count'),
				])
				.where('cell.count', '>', '0')
				.groupBy('cell.ordinality'),
		)
		.with('histograms', (database) =>
			database
				.selectFrom('histogram_cells')
				.select((eb) =>
					eb.fn.agg<Record<string, string>>('jsonb_object_agg', ['index', 'count']).as('histogram'),
				),
		)
		.selectFrom('counters')
		.leftJoin('histograms', (join) => join.on(sql`true`))
		.selectAll('counters')
		.select('histograms.histogram')
		.executeTakeFirst();

	const totals = row ? executionMetricTotalsFromRow(row) : undefined;
	return summarizeExecutionMetrics(totals ? [totals] : []);
};
