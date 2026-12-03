import type {
	FunctionListActivity,
	FunctionListItem,
	FunctionListRange,
	FunctionListSort,
} from '~core/data-types';
import { db } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { FunctionMetrics } from '~db/services';

type FunctionList = {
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

export const listFunctions = async (input: {
	organizationId: string;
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
}): Promise<FunctionList> => {
	const empty: FunctionList = { functions: [], nextCursor: null, from: null, to: null };

	const query = FunctionMetrics.resolveListQuery(
		{
			projectId: input.projectId,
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

	const payload = await FunctionMetrics.list(db, {
		...query,
		organizationId: input.organizationId,
	});

	return {
		functions: payload.items.map(compactFunction),
		nextCursor: payload.next_cursor,
		from: payload.from.toISOString(),
		to: payload.to.toISOString(),
	};
};
