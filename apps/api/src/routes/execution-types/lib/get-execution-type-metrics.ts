import { TABLES } from '~core/constants';
import type { ExecutionTypeMetrics, FunctionListRange } from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { db } from '~db';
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

	const [summary, history, deployments] = await Promise.all([
		ExecutionMetrics.summary(query),
		ExecutionMetrics.history(query),
		db
			.selectFrom(TABLES.Deploy)
			.select(['id', 'release', 'first_seen_at'])
			.where('project_id', '=', input.projectId)
			.where('organization_id', '=', input.organizationId)
			.where('environment', '=', typeRow.environment)
			.where('first_seen_at', '>=', window.from)
			.where('first_seen_at', '<', window.to)
			.orderBy('first_seen_at')
			.orderBy('id')
			.execute(),
	]);

	if (!summary || !history) return 'not_found';

	return {
		summary,
		history,
		deployments,
		from: window.from,
		to: window.to,
		bucket_minutes: window.bucketMinutes,
	};
};
