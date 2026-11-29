import type { ExecutionTypeMetrics, FunctionListRange } from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { ExecutionMetrics, ExecutionTypes } from '~db/services';

type GetExecutionTypeMetricsInput = {
	organizationId: string;
	projectId: string;
	executionTypeId: string;
	range: FunctionListRange;
	from?: string;
	to?: string;
};

export const getExecutionTypeMetrics = async (
	input: GetExecutionTypeMetricsInput,
): Promise<ExecutionTypeMetrics | 'not_found' | 'invalid_window'> => {
	const typeRow = await ExecutionTypes.find({
		projectId: input.projectId,
		organizationId: input.organizationId,
		executionTypeId: input.executionTypeId,
	});

	if (!typeRow) return 'not_found';

	const now = new Date(Math.floor(Date.now() / 60_000) * 60_000);

	const window = resolveFunctionTimeWindow(
		{ range: input.range, from: input.from, to: input.to },
		now,
	);

	if (!window) return 'invalid_window';

	const query = {
		organizationId: input.organizationId,
		projectId: input.projectId,
		environment: typeRow.environment,
		executionTypeId: typeRow.id,
		range: input.range,
		from: window.from,
		to: window.to,
	};

	const [summary, history] = await Promise.all([
		ExecutionMetrics.summary(query),
		ExecutionMetrics.history(query),
	]);

	if (!summary || !history) return 'not_found';

	return {
		summary,
		history,
		from: window.from,
		to: window.to,
		bucket_minutes: window.bucketMinutes,
	};
};
