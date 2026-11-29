import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { FunctionExecution, FunctionListRange } from '~core/data-types';
import { parseRuntimeExecutionKind } from '~core/lib';
import type { Environment } from '../../../schemas/schema-primitives';
import type { DB } from '../../../types';
import { functionMetricSource } from './function-metric-source';
import { summarizeFunctionMetrics } from './function-metric-summary';

type ListFunctionExecutionsInput = {
	organizationId: string;
	projectId: string;
	logicalKey: string;
	release?: string;
	environment: Environment;
	from: Date;
	to: Date;
	range: FunctionListRange;
};

export const listFunctionExecutions = async (
	database: Kysely<DB>,
	input: ListFunctionExecutionsInput,
): Promise<FunctionExecution[]> => {
	const { organizationId, projectId, logicalKey, release, environment } = input;

	let metrics = database
		.selectFrom(functionMetricSource(database, input).as('metrics'))
		.innerJoin(`${TABLES.Function} as fn`, (join) =>
			join
				.onRef('fn.id', '=', 'metrics.function_id')
				.onRef('fn.project_id', '=', 'metrics.project_id'),
		)
		.selectAll('metrics')
		.where('fn.logical_key', '=', logicalKey)
		.where('fn.identity_kind', '=', release ? 'release_scoped' : 'stable');

	if (release) metrics = metrics.where('fn.release', '=', release);

	const rows = await database
		.with(
			(cte) => cte('metrics').materialized(),
			() => metrics,
		)
		.with('counters', (db) =>
			db
				.selectFrom('metrics')
				.select('execution_type_id')
				.select((eb) => [
					eb.fn.sum<string>('started_calls').as('started_calls'),
					eb.cast<string>(eb.fn.sum('completed_calls'), 'text').as('completed_calls'),
					eb.cast<string>(eb.fn.sum('failed_calls'), 'text').as('failed_calls'),
					eb.cast<string>(eb.fn.sum('duration_sample_count'), 'text').as('duration_sample_count'),
					eb.fn.sum<number>('duration_sample_sum_us').as('duration_sample_sum_us'),
				])
				.groupBy('execution_type_id'),
		)
		.with('histogram_cells', (db) =>
			db
				.selectFrom('metrics')
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
				unnest(${eb.ref('metrics.duration_histogram')}) WITH ORDINALITY
			`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select('execution_type_id')
				.select((eb) => [
					eb(eb.cast<number>('cell.ordinality', 'integer'), '-', 1).as('index'),
					eb.cast<string>(eb.fn.sum('cell.count'), 'text').as('count'),
				])
				.where('cell.count', '>', '0')
				.groupBy(['execution_type_id', 'cell.ordinality']),
		)
		.with('histograms', (db) =>
			db
				.selectFrom('histogram_cells')
				.select('execution_type_id')
				.select((eb) =>
					eb.fn.agg<Record<string, string>>('jsonb_object_agg', ['index', 'count']).as('histogram'),
				)
				.groupBy('execution_type_id'),
		)
		.selectFrom('counters')
		.innerJoin(`${TABLES.ExecutionType} as execution`, 'execution.id', 'counters.execution_type_id')
		.leftJoin('histograms', 'histograms.execution_type_id', 'counters.execution_type_id')
		.select([
			'execution.id',
			'execution.execution_key',
			'execution.environment',
			'execution.kind',
			'execution.http_method',
			'execution.route',
			'execution.name',
			'counters.completed_calls',
			'counters.failed_calls',
			'counters.duration_sample_count',
			'counters.duration_sample_sum_us',
			'histograms.histogram',
		])
		.select((eb) => eb.cast<string>('counters.started_calls', 'text').as('started_calls'))
		.where('execution.project_id', '=', projectId)
		.where('execution.organization_id', '=', organizationId)
		.where('execution.environment', '=', environment)
		.orderBy('counters.started_calls', 'desc')
		.orderBy('execution.id')
		.execute();

	return rows.map((row) => {
		const summary = summarizeFunctionMetrics([row]);

		return {
			id: row.id,
			execution_key: row.execution_key,
			environment: row.environment,
			kind: parseRuntimeExecutionKind(row.kind),
			http_method: row.http_method,
			route: row.route,
			name: row.name,
			started_calls: row.started_calls,
			failed_calls: row.failed_calls,
			p95_duration_ms: summary.p95_duration_ms,
			p95_overflow: summary.p95_overflow,
			average_calls_per_execution: null,
		};
	});
};
