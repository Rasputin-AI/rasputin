import type {
	FunctionListActivity,
	FunctionListItem,
	FunctionListRange,
	FunctionListSort,
} from '~core/data-types';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';
import { Projects } from '../../projects-service/projects-service';
import { resolveFunctionListQuery } from './function-list-query';
import { listFunctions } from './list-functions';

type FunctionListForUser = {
	functions: ReturnType<typeof compactFunction>[];
	nextCursor: string | null;
	from: string | null;
	to: string | null;
};

const compactFunction = (item: FunctionListItem) => ({
	logicalKey: item.logical_key,
	identityKind: item.identity_kind,
	release: item.release,
	bindingName: item.binding_name,
	path: item.path,
	startedCalls: item.started_calls,
	completedCalls: item.completed_calls,
	failedCalls: item.failed_calls,
	failureRate: item.failure_rate,
	averageDurationMs: item.average_duration_ms,
	p95DurationMs: item.p95_duration_ms,
	p95Overflow: item.p95_overflow,
	averageCallsPerExecution: item.average_calls_per_execution,
	lastObservedAt: item.last_observed_at?.toISOString() ?? null,
});

export const listFunctionsForUser = async (input: {
	userId: string;
	projectId: string;
	environment: Environment;
	range: FunctionListRange;
	sort: FunctionListSort;
	activity: FunctionListActivity;
	q?: string;
	named?: boolean;
	executionTypeId?: string;
	from?: string;
	to?: string;
	cursor?: string;
}): Promise<FunctionListForUser> => {
	const empty: FunctionListForUser = { functions: [], nextCursor: null, from: null, to: null };

	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});
	if (!project) return empty;

	const query = resolveFunctionListQuery(
		{
			projectId: project.id,
			environment: input.environment,
			range: input.range ?? '24h',
			sort: input.sort ?? 'calls',
			q: input.q?.trim() ?? '',
			named: input.named,
			activity: input.activity ?? 'all',
			from: input.from,
			to: input.to,
			executionTypeId: input.executionTypeId,
		},
		input.cursor,
	);
	if (!query) return empty;

	const payload = await listFunctions(db, { ...query, organizationId: project.organizationId });

	return {
		functions: payload.items.map(compactFunction),
		nextCursor: payload.next_cursor,
		from: payload.from.toISOString(),
		to: payload.to.toISOString(),
	};
};
