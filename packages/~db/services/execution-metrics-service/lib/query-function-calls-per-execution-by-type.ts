import { db } from '../../..';
import { averageCallsPerExecution } from './average-calls-per-execution';
import { executionMetricSource } from './execution-metric-source';
import { functionStartedCallsQuery } from './function-started-calls-query';
import {
	type QueryExecutionMetricsInput,
	resolveExecutionMetricsWindow,
} from './resolve-execution-metrics-window';

type ExecutionTypeCallsPerExecution = {
	execution_type_id: string;
	started_calls: string;
	started_executions: string | null;
	average_calls_per_execution: number | null;
};

export const queryFunctionCallsPerExecutionByType = async (
	input: QueryExecutionMetricsInput & {
		logicalKey: string;
		executionTypeIds: readonly string[];
	},
): Promise<ExecutionTypeCallsPerExecution[] | null> => {
	const window = await resolveExecutionMetricsWindow(input);
	if (!window) return null;
	if (input.executionTypeIds.length === 0) return [];

	const from = window.from;
	const to = window.to;
	const ids = [...input.executionTypeIds];
	const scoped = { ...input, from, to, executionTypeId: undefined };

	const [denominators, calls] = await Promise.all([
		db
			.selectFrom(executionMetricSource(scoped).as('metrics'))
			.select('metrics.execution_type_id')
			.select((eb) =>
				eb.cast<string>(eb.fn.sum('started_executions'), 'text').as('started_executions'),
			)
			.where('metrics.execution_type_id', 'in', ids)
			.groupBy('metrics.execution_type_id')
			.execute(),
		functionStartedCallsQuery(scoped)
			.where('fn.logical_key', '=', input.logicalKey)
			.where('metrics.execution_type_id', 'in', ids)
			.select('metrics.execution_type_id')
			.select((eb) =>
				eb.cast<string>(eb.fn.sum('metrics.started_calls'), 'text').as('started_calls'),
			)
			.groupBy('metrics.execution_type_id')
			.execute(),
	]);

	const denomByType = new Map(
		denominators.map((row) => [row.execution_type_id, row.started_executions]),
	);
	const callsByType = new Map(calls.map((row) => [row.execution_type_id, row.started_calls]));

	return ids.map((execution_type_id) => {
		const startedExecutions = denomByType.get(execution_type_id);
		const startedCalls = callsByType.get(execution_type_id) ?? '0';

		if (startedExecutions == null) {
			return {
				execution_type_id,
				started_calls: startedCalls,
				started_executions: null,
				average_calls_per_execution: null,
			};
		}

		return {
			execution_type_id,
			started_calls: startedCalls,
			started_executions: startedExecutions,
			average_calls_per_execution: averageCallsPerExecution(
				BigInt(startedCalls),
				BigInt(startedExecutions),
			),
		};
	});
};
