import { ROUTES } from '~core/constants';
import type {
	FunctionDetail,
	FunctionExecution,
	FunctionHistoryBucket,
	FunctionListRange,
	FunctionMetricSummary,
} from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { WEB_ORIGIN } from '~core/origin';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';
import { Projects } from '../../projects-service/projects-service';
import { getFunctionDetail } from './get-function-detail';

const compactSummary = (summary: FunctionMetricSummary) => ({
	startedCalls: summary.started_calls,
	completedCalls: summary.completed_calls,
	failedCalls: summary.failed_calls,
	failureRate: summary.failure_rate,
	durationSampleCount: summary.duration_sample_count,
	averageDurationMs: summary.average_duration_ms,
	p50DurationMs: summary.p50_duration_ms,
	p95DurationMs: summary.p95_duration_ms,
	p50Overflow: summary.p50_overflow,
	p95Overflow: summary.p95_overflow,
});

const compactHistory = (bucket: FunctionHistoryBucket) => ({
	from: bucket.from.toISOString(),
	to: bucket.to.toISOString(),
	...compactSummary(bucket),
});

const compactExecution = (execution: FunctionExecution) => ({
	id: execution.id,
	executionKey: execution.execution_key,
	environment: execution.environment,
	kind: execution.kind,
	httpMethod: execution.http_method,
	route: execution.route,
	name: execution.name,
	startedCalls: execution.started_calls,
	failedCalls: execution.failed_calls,
	p95DurationMs: execution.p95_duration_ms,
	p95Overflow: execution.p95_overflow,
	averageCallsPerExecution: execution.average_calls_per_execution,
});

const compactDetail = (projectId: string, detail: FunctionDetail) => ({
	logicalKey: detail.function.logical_key,
	identityKind: detail.function.identity_kind,
	bindingName: detail.function.binding_name,
	path: detail.function.path,
	sourceRelease: detail.source_release,
	observedReleases: detail.observed_releases,
	url: `${WEB_ORIGIN}${ROUTES.web.dashboard.projectFunctions(projectId)}`,
	from: detail.from.toISOString(),
	to: detail.to.toISOString(),
	bucketMinutes: detail.bucket_minutes,
	executionTypeId: detail.execution_type_id,
	averageCallsPerExecution: detail.average_calls_per_execution,
	summary: compactSummary(detail.summary),
	executions: detail.executions.map(compactExecution),
	history: detail.history.map(compactHistory),
});

export const getFunctionMetricsForUser = async (input: {
	userId: string;
	projectId: string;
	logicalKey: string;
	environment: Environment;
	range: FunctionListRange;
	release?: string;
	executionTypeId?: string;
	from?: string;
	to?: string;
}) => {
	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});
	if (!project) return { function: null };

	const range = input.range;
	const now = new Date(Math.floor(Date.now() / 60_000) * 60_000);
	const window = resolveFunctionTimeWindow({ range, from: input.from, to: input.to }, now);
	if (!window) return { function: null };

	const detail = await getFunctionDetail(db, {
		organizationId: project.organizationId,
		projectId: project.id,
		logicalKey: input.logicalKey,
		release: input.release,
		executionTypeId: input.executionTypeId,
		environment: input.environment,
		range,
		from: window.from,
		to: window.to,
	});
	if (!detail) return { function: null };

	return { function: compactDetail(project.id, detail) };
};
