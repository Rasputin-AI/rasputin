import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { FunctionListRange, FunctionListSort } from '~core/data-types';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';
import { executionMetricSource } from './execution-metric-source';

export type ExecutionTypeListAfter = {
	sortValue: string | null;
	lastSeenAt: Date | null;
	executionKey: string;
	environment: Environment;
};

export type ExecutionTypeListRow = {
	id: string;
	execution_key: string;
	environment: Environment;
	kind: string;
	http_method: string | null;
	route: string | null;
	name: string | null;
	last_seen_at: Date | null;
	started_executions: string | null;
	average_duration_ms: number | null;
	failure_rate: number | null;
	duration_sample_count: string | null;
	sort_value: string | null;
};

const sortColumns = {
	calls: 'started_executions',
	average: 'average_duration_ms',
	failure: 'failure_rate',
} as const satisfies Record<FunctionListSort, string>;

const lastSeenAfter = (after: ExecutionTypeListAfter) => {
	if (after.lastSeenAt === null) {
		return sql<boolean>`
			scoped_types.last_seen_at IS NULL
			AND (
				scoped_types.execution_key < ${after.executionKey}
				OR (
					scoped_types.execution_key = ${after.executionKey}
					AND scoped_types.environment < ${after.environment}
				)
			)
		`;
	}

	return sql<boolean>`
		scoped_types.last_seen_at < ${after.lastSeenAt}
		OR (
			scoped_types.last_seen_at = ${after.lastSeenAt}
			AND scoped_types.execution_key < ${after.executionKey}
		)
		OR (
			scoped_types.last_seen_at = ${after.lastSeenAt}
			AND scoped_types.execution_key = ${after.executionKey}
			AND scoped_types.environment < ${after.environment}
		)
		OR scoped_types.last_seen_at IS NULL
	`;
};

const whereAfterCursor = (sort: FunctionListSort, after: ExecutionTypeListAfter) => {
	const sortValue = sql.ref(`totals.${sortColumns[sort]}`);
	const identity = lastSeenAfter(after);

	if (after.sortValue === null) {
		return sql<boolean>`${sortValue} IS NULL AND (${identity})`;
	}

	const cursorValue =
		sort === 'calls' ? sql`${after.sortValue}::numeric` : sql`${after.sortValue}::double precision`;

	return sql<boolean>`
		${sortValue} < ${cursorValue}
		OR (${sortValue} = ${cursorValue} AND (${identity}))
		OR ${sortValue} IS NULL
	`;
};

export const queryExecutionTypeList = async (input: {
	organizationId: string;
	projectId: string;
	environment: Environment;
	range: FunctionListRange;
	from: Date;
	to: Date;
	sort: FunctionListSort;
	q?: string;
	after: ExecutionTypeListAfter | null;
	limit: number;
}): Promise<ExecutionTypeListRow[]> => {
	const { organizationId, projectId, environment, sort, after, limit } = input;
	const sortValue = sql.ref(`totals.${sortColumns[sort]}`);
	const search = input.q?.trim();

	let page = db
		.with('scoped_types', (database) => {
			let types = database
				.selectFrom(TABLES.ExecutionType)
				.select([
					'id',
					'execution_key',
					'environment',
					'kind',
					'http_method',
					'route',
					'name',
					'last_seen_at',
				])
				.where('project_id', '=', projectId)
				.where('organization_id', '=', organizationId)
				.where('environment', '=', environment);

			if (search) {
				const pattern = `%${search.replaceAll(/[\\%_]/g, '\\$&')}%`;
				types = types.where('execution_key', 'ilike', pattern);
			}

			return types;
		})
		.with(
			(cte) => cte('metric_rows').materialized(),
			() =>
				executionMetricSource({
					projectId,
					environment,
					range: input.range,
					from: input.from,
					to: input.to,
				}),
		)
		.with('totals', (database) =>
			database
				.selectFrom('metric_rows as metrics')
				.select('metrics.execution_type_id')
				.select((eb) => [
					eb.fn.sum<string | null>('metrics.started_executions').as('started_executions'),
					eb.fn.sum<string | null>('metrics.completed_executions').as('completed_executions'),
					eb.fn.sum<string | null>('metrics.failed_executions').as('failed_executions'),
					eb.fn.sum<string | null>('metrics.duration_sample_count').as('duration_sample_count'),
					sql<number | null>`
						${eb.fn.sum('metrics.duration_sample_sum_us')} / nullif(${eb.fn.sum('metrics.duration_sample_count')}, 0)::double precision / 1000
					`.as('average_duration_ms'),
					sql<number | null>`
						(100 * ${eb.fn.sum('metrics.failed_executions')} / nullif(${eb.fn.sum('metrics.completed_executions')}, 0))::double precision
					`.as('failure_rate'),
				])
				.groupBy('metrics.execution_type_id'),
		)
		.selectFrom('scoped_types')
		.leftJoin('totals', 'totals.execution_type_id', 'scoped_types.id')
		.select([
			'scoped_types.id',
			'scoped_types.execution_key',
			'scoped_types.environment',
			'scoped_types.kind',
			'scoped_types.http_method',
			'scoped_types.route',
			'scoped_types.name',
			'scoped_types.last_seen_at',
		])
		.select((eb) => [
			eb.cast<string | null>('totals.started_executions', 'text').as('started_executions'),
			'totals.average_duration_ms',
			eb.cast<string | null>('totals.duration_sample_count', 'text').as('duration_sample_count'),
			'totals.failure_rate',
			sql<string | null>`${sortValue}::text`.as('sort_value'),
		]);

	if (after) page = page.where(whereAfterCursor(sort, after));

	return page
		.orderBy(sql`${sortValue} DESC NULLS LAST`)
		.orderBy(sql`scoped_types.last_seen_at DESC NULLS LAST`)
		.orderBy('scoped_types.execution_key', 'desc')
		.orderBy('scoped_types.environment', 'desc')
		.limit(limit)
		.execute();
};
