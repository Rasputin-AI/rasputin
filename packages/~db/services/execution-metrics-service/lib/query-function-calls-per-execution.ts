import type { ExecutionFunctionCallsPerExecution } from '~core/data-types';
import { db } from '../../..';
import { averageCallsPerExecution } from './average-calls-per-execution';
import { executionMetricSource } from './execution-metric-source';
import { functionStartedCallsQuery } from './function-started-calls-query';
import {
	type QueryExecutionMetricsInput,
	resolveExecutionMetricsWindow,
} from './resolve-execution-metrics-window';

export const queryFunctionCallsPerExecution = async (
	input: QueryExecutionMetricsInput & { logicalKeys?: readonly string[] },
): Promise<ExecutionFunctionCallsPerExecution[] | null> => {
	const window = await resolveExecutionMetricsWindow(input);
	if (!window) return null;

	const from = window.from;
	const to = window.to;
	const scoped = { ...input, from, to };
	const [denominator, telemetry] = await Promise.all([
		db
			.selectFrom(executionMetricSource(scoped).as('metrics'))
			.select((eb) =>
				eb.cast<string>(eb.fn.sum('started_executions'), 'text').as('started_executions'),
			)
			.executeTakeFirst(),
		functionStartedCallsQuery(scoped).select('fn.logical_key').limit(1).executeTakeFirst(),
	]);

	if (denominator?.started_executions === null || denominator?.started_executions === undefined) {
		return null;
	}
	if (!telemetry) return null;

	const startedExecutions = BigInt(denominator.started_executions);
	if (startedExecutions === 0n) return null;

	let calls = functionStartedCallsQuery(scoped);
	if (input.logicalKeys && input.logicalKeys.length > 0) {
		calls = calls.where('fn.logical_key', 'in', [...input.logicalKeys]);
	}

	const rows = await calls
		.select('fn.logical_key')
		.select((eb) => eb.cast<string>(eb.fn.sum('metrics.started_calls'), 'text').as('started_calls'))
		.groupBy('fn.logical_key')
		.orderBy('fn.logical_key')
		.execute();

	const byKey = new Map(rows.map((row) => [row.logical_key, BigInt(row.started_calls)]));
	const keys =
		input.logicalKeys && input.logicalKeys.length > 0
			? [...input.logicalKeys]
			: rows.map((row) => row.logical_key);

	return keys.map((logicalKey) => {
		const startedCalls = byKey.get(logicalKey) ?? 0n;
		return {
			logical_key: logicalKey,
			started_calls: startedCalls.toString(),
			started_executions: startedExecutions.toString(),
			average_calls_per_execution: averageCallsPerExecution(startedCalls, startedExecutions),
		};
	});
};
