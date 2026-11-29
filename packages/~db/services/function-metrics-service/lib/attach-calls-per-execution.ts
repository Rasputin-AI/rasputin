import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { FunctionListItem } from '~core/data-types';
import { db } from '../../..';
import { averageCallsPerExecution } from '../../execution-metrics-service/lib/average-calls-per-execution';
import {
	executionMetricSource,
	functionStartedCallSource,
} from '../../execution-metrics-service/lib/execution-metric-source';
import { resolveExecutionMetricsWindow } from '../../execution-metrics-service/lib/resolve-execution-metrics-window';
import type { FunctionListQuery } from './function-list-query';

export const attachCallsPerExecution = async (
	items: Array<Omit<FunctionListItem, 'average_calls_per_execution'>>,
	input: FunctionListQuery & { organizationId: string },
): Promise<FunctionListItem[]> => {
	if (!input.executionTypeId || items.length === 0) {
		return items.map((item) => ({ ...item, average_calls_per_execution: null }));
	}

	const window = await resolveExecutionMetricsWindow({
		organizationId: input.organizationId,
		projectId: input.projectId,
		environment: input.environment,
		executionTypeId: input.executionTypeId,
		range: input.range,
		from: input.from,
		to: input.to,
	});
	if (!window) return items.map((item) => ({ ...item, average_calls_per_execution: null }));

	const scoped = {
		projectId: input.projectId,
		environment: input.environment,
		range: input.range,
		from: window.from,
		to: window.to,
		executionTypeId: input.executionTypeId,
	};
	const logicalKeys = [...new Set(items.map((item) => item.logical_key))];

	const [denominator, rows] = await Promise.all([
		db
			.selectFrom(executionMetricSource(scoped).as('metrics'))
			.select((eb) =>
				eb.cast<string>(eb.fn.sum('started_executions'), 'text').as('started_executions'),
			)
			.executeTakeFirst(),
		db
			.selectFrom(functionStartedCallSource(scoped).as('metrics'))
			.innerJoin(`${TABLES.Function} as fn`, (join) =>
				join
					.onRef('fn.id', '=', 'metrics.function_id')
					.onRef('fn.project_id', '=', 'metrics.project_id'),
			)
			.select(['fn.logical_key'])
			.select(
				sql<string>`
					CASE
						WHEN fn.identity_kind = 'release_scoped' THEN coalesce(fn.release, '')
						ELSE ''
					END
				`.as('release_key'),
			)
			.select((eb) =>
				eb.cast<string>(eb.fn.sum('metrics.started_calls'), 'text').as('started_calls'),
			)
			.where('fn.logical_key', 'in', logicalKeys)
			.groupBy([
				'fn.logical_key',
				sql`CASE WHEN fn.identity_kind = 'release_scoped' THEN coalesce(fn.release, '') ELSE '' END`,
			])
			.execute(),
	]);

	if (denominator?.started_executions === null || denominator?.started_executions === undefined) {
		return items.map((item) => ({ ...item, average_calls_per_execution: null }));
	}

	const startedExecutions = BigInt(denominator.started_executions);
	if (startedExecutions === 0n) {
		return items.map((item) => ({ ...item, average_calls_per_execution: null }));
	}

	const byKey = new Map(
		rows.map((row) => [
			`${row.logical_key}:${row.release_key}`,
			averageCallsPerExecution(BigInt(row.started_calls), startedExecutions),
		]),
	);
	const zero = averageCallsPerExecution(0n, startedExecutions);

	return items.map((item) => ({
		...item,
		average_calls_per_execution: byKey.get(`${item.logical_key}:${item.release ?? ''}`) ?? zero,
	}));
};
