import { TABLES } from '~core/constants';
import { db } from '../../..';
import { functionStartedCallSource } from './execution-metric-source';
import type { QueryExecutionMetricsInput } from './resolve-execution-metrics-window';

export const functionStartedCallsQuery = (
	input: QueryExecutionMetricsInput & { from: Date; to: Date },
) => {
	let metrics = db
		.selectFrom(functionStartedCallSource(input).as('metrics'))
		.innerJoin(`${TABLES.Function} as fn`, (join) =>
			join
				.onRef('fn.id', '=', 'metrics.function_id')
				.onRef('fn.project_id', '=', 'metrics.project_id'),
		)
		.where('fn.identity_kind', '=', input.release ? 'release_scoped' : 'stable');

	if (input.release) metrics = metrics.where('fn.release', '=', input.release);
	return metrics;
};
