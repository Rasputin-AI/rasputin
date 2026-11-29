import { ROUTES } from '~core/constants';
import type {
	ExecutionMetricHistoryBucket,
	ExecutionMetricSummary,
	FunctionListRange,
} from '~core/data-types';
import { parseRuntimeExecutionKind } from '~core/lib';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { WEB_ORIGIN } from '~core/origin';
import type { Environment } from '../../../schemas/schema-primitives';
import { ExecutionTypes } from '../../execution-types-service/execution-types-service';
import { Projects } from '../../projects-service/projects-service';
import { queryExecutionMetricsHistory } from './query-execution-metrics-history';
import { queryExecutionMetricsSummary } from './query-execution-metrics-summary';

const compactSummary = (summary: ExecutionMetricSummary) => ({
	startedExecutions: summary.started_executions,
	completedExecutions: summary.completed_executions,
	failedExecutions: summary.failed_executions,
	failureRate: summary.failure_rate,
	durationSampleCount: summary.duration_sample_count,
	averageDurationMs: summary.average_duration_ms,
	p50DurationMs: summary.p50_duration_ms,
	p95DurationMs: summary.p95_duration_ms,
	p99DurationMs: summary.p99_duration_ms,
	p50Overflow: summary.p50_overflow,
	p95Overflow: summary.p95_overflow,
	p99Overflow: summary.p99_overflow,
});

const compactHistory = (bucket: ExecutionMetricHistoryBucket) => ({
	from: bucket.from.toISOString(),
	to: bucket.to.toISOString(),
	...compactSummary(bucket),
});

export const getExecutionMetricsForUser = async (input: {
	userId: string;
	projectId: string;
	executionTypeId: string;
	environment: Environment;
	range: FunctionListRange;
	from?: string;
	to?: string;
}) => {
	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});
	if (!project) return { metrics: null };

	const typeRow = await ExecutionTypes.find({
		projectId: project.id,
		organizationId: project.organizationId,
		executionTypeId: input.executionTypeId,
	});
	if (!typeRow || typeRow.environment !== input.environment) return { metrics: null };

	const now = new Date(Math.floor(Date.now() / 60_000) * 60_000);
	const range = input.range;
	const window = resolveFunctionTimeWindow({ range, from: input.from, to: input.to }, now);
	if (!window) return { metrics: null };

	const query = {
		organizationId: project.organizationId,
		projectId: project.id,
		environment: typeRow.environment,
		executionTypeId: typeRow.id,
		range,
		from: window.from,
		to: window.to,
	};

	const [summary, history] = await Promise.all([
		queryExecutionMetricsSummary(query),
		queryExecutionMetricsHistory(query),
	]);
	if (!summary || !history) return { metrics: null };

	return {
		metrics: {
			executionTypeId: typeRow.id,
			executionKey: typeRow.execution_key,
			environment: typeRow.environment,
			kind: parseRuntimeExecutionKind(typeRow.kind),
			httpMethod: typeRow.http_method,
			route: typeRow.route,
			name: typeRow.name,
			url: `${WEB_ORIGIN}${ROUTES.web.dashboard.projectExecutionType(project.id, typeRow.id)}`,
			from: window.from.toISOString(),
			to: window.to.toISOString(),
			bucketMinutes: window.bucketMinutes,
			summary: compactSummary(summary),
			history: history.map(compactHistory),
		},
	};
};
