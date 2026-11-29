import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { FunctionDetail, FunctionListRange } from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import type { Environment } from '../../../schemas/schema-primitives';
import type { DB } from '../../../types';
import { queryFunctionCallsPerExecutionByType } from '../../execution-metrics-service/lib/query-function-calls-per-execution-by-type';
import { summarizeFunctionMetrics } from './function-metric-summary';
import { getFunctionHistory } from './get-function-history';
import { listFunctionExecutions } from './list-function-executions';

type GetFunctionDetailInput = {
	organizationId: string;
	projectId: string;
	logicalKey: string;
	release?: string;
	executionTypeId?: string;
	environment: Environment;
	range: FunctionListRange;
	to: Date;
	from?: Date;
};

export const getFunctionDetail = async (
	database: Kysely<DB>,
	input: GetFunctionDetailInput,
): Promise<FunctionDetail | null> => {
	const {
		projectId,
		organizationId,
		logicalKey,
		release,
		executionTypeId,
		environment,
		range,
		to,
	} = input;

	const window = resolveFunctionTimeWindow(
		{ range, from: input.from?.toISOString(), to: to.toISOString() },
		to,
	);

	if (!window) return null;

	const { from, bucketMinutes } = window;
	const minutes = (to.getTime() - from.getTime()) / 60_000;

	let versions = database
		.selectFrom(TABLES.Function)
		.innerJoin(TABLES.Project, 'project.id', 'functions.project_id')
		.where('functions.project_id', '=', projectId)
		.where('project.organization_id', '=', organizationId)
		.where('functions.logical_key', '=', logicalKey)
		.where('functions.identity_kind', '=', release ? 'release_scoped' : 'stable');

	if (release) versions = versions.where('functions.release', '=', release);

	const fn = await versions
		.select((eb) => [
			'functions.logical_key',
			'functions.identity_kind',
			'functions.release',
			eb.fn.coalesce('functions.display_name', 'functions.binding_name').as('binding_name'),
			eb.fn.coalesce('functions.display_path', 'functions.path').as('path'),
			eb
				.ref('functions.source_range')
				.$castTo<FunctionDetail['function']['source_range']>()
				.as('source_range'),
		])
		.orderBy('functions.id', 'desc')
		.executeTakeFirst();

	if (!fn) return null;

	const executions = await listFunctionExecutions(database, { ...input, from });

	if (executionTypeId && !executions.some((execution) => execution.id === executionTypeId)) {
		return null;
	}

	const [rows, deployments, rates] = await Promise.all([
		getFunctionHistory(database, {
			...input,
			from,
			bucketMinutes,
		}),
		database
			.selectFrom(TABLES.Deploy)
			.select(['id', 'release', 'first_seen_at'])
			.where('project_id', '=', projectId)
			.where('organization_id', '=', organizationId)
			.where('environment', '=', environment)
			.where('first_seen_at', '>=', from)
			.where('first_seen_at', '<', to)
			.orderBy('first_seen_at')
			.orderBy('id')
			.execute(),
		queryFunctionCallsPerExecutionByType({
			organizationId,
			projectId,
			environment,
			range,
			from,
			to: window.to,
			release,
			logicalKey,
			executionTypeIds: executions.map((execution) => execution.id),
		}),
	]);

	const rateByType = new Map(
		(rates ?? []).map((row) => [row.execution_type_id, row.average_calls_per_execution]),
	);

	const byTime = new Map(rows.map((row) => [row.bucket_start.getTime(), row]));
	const bucketMs = bucketMinutes * 60_000;

	const history = Array.from({ length: Math.ceil(minutes / bucketMinutes) }, (_, index) => {
		const start = new Date(from.getTime() + index * bucketMs);
		const row = byTime.get(start.getTime());

		return {
			from: start,
			to: new Date(Math.min(start.getTime() + bucketMs, to.getTime())),
			...summarizeFunctionMetrics(row ? [row] : []),
		};
	});

	return {
		function: {
			logical_key: fn.logical_key,
			identity_kind: fn.identity_kind,
			binding_name: fn.binding_name,
			path: fn.path,
			source_range: fn.source_range,
		},
		source_release: fn.release,
		observed_releases: [...new Set(rows.flatMap((row) => row.releases))].sort(),
		deployments,
		from,
		to,
		bucket_minutes: bucketMinutes,
		executions: executions.map((execution) => ({
			...execution,
			average_calls_per_execution: rateByType.get(execution.id) ?? null,
		})),
		execution_type_id: executionTypeId ?? null,
		summary: summarizeFunctionMetrics(rows),
		average_calls_per_execution: executionTypeId ? (rateByType.get(executionTypeId) ?? null) : null,
		history,
	};
};
