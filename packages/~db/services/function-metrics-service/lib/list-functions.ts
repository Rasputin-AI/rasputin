import { type Kysely, type RawBuilder, sql } from 'kysely';
import { TABLES } from '~core/constants';
import { FUNCTION_LIST_PAGE_SIZE } from '~core/constants/function-explorer';
import type { FunctionListItem, FunctionListPayload, FunctionListSort } from '~core/data-types';
import { functionMetricsQuantileDuration } from '~core/lib/function-metrics/function-metrics-quantile';
import { encodeJsonBase64Url } from '../../../../~utils/binary';
import type { DB } from '../../../types';
import { attachCallsPerExecution } from './attach-calls-per-execution';
import type { FunctionListCursor, FunctionListQuery } from './function-list-query';
import { functionMetricSource } from './function-metric-source';

type ListFunctionsInput = FunctionListQuery & { organizationId: string };

type FunctionListRow = Omit<
	FunctionListItem,
	'p95_duration_ms' | 'p95_overflow' | 'average_calls_per_execution'
> & {
	p95_bucket: number | null;
	sort_value: string | null;
	release_key: string;
};

const functionReleaseKey = sql<string>`
	CASE
		WHEN fn.identity_kind = 'release_scoped' THEN coalesce(fn.release, '')
		ELSE ''
	END
`;

const sortColumns = {
	calls: 'started_calls',
	average: 'average_duration_ms',
	failure: 'failure_rate',
} as const satisfies Record<FunctionListSort, string>;

const observedCursorPredicate = (
	sort: FunctionListSort,
	after: FunctionListCursor,
	sortValue: RawBuilder<unknown>,
) => {
	const afterIdentity = sql<boolean>`
		(logical_key, release_key) > (${after.logicalKey}, ${after.release})
	`;
	const cursorValue =
		sort === 'calls' ? sql`${after.sortValue}::numeric` : sql`${after.sortValue}::double precision`;

	return sql<boolean>`
		(${sortValue} < ${cursorValue}
		OR (${sortValue} = ${cursorValue} AND ${afterIdentity}))
	`;
};

const selectObservedFunctionRows = async (
	database: Kysely<DB>,
	input: ListFunctionsInput,
	limit: number,
): Promise<FunctionListRow[]> => {
	const { projectId, organizationId, sort, q, named, after } = input;
	const sortValue = sql.ref(`function_statistics.${sortColumns[sort]}`);

	// Rank from totals first, then unnest histograms for the page only.
	return database
		.with(
			(cte) => cte('metric_rows').materialized(),
			() => functionMetricSource(database, input),
		)
		.with('function_totals', (db) =>
			db
				.selectFrom('metric_rows as metrics')
				.innerJoin(`${TABLES.Function} as fn`, (join) =>
					join
						.onRef('fn.id', '=', 'metrics.function_id')
						.onRef('fn.project_id', '=', 'metrics.project_id'),
				)
				.innerJoin(TABLES.Project, 'project.id', 'fn.project_id')
				.where('project.organization_id', '=', organizationId)
				.where('fn.project_id', '=', projectId)
				.select((eb) => [
					'fn.logical_key',
					'fn.identity_kind',
					functionReleaseKey.as('release_key'),
					eb.fn.sum<string | null>('metrics.started_calls').as('started_calls'),
					eb.fn.sum<string | null>('metrics.completed_calls').as('completed_calls'),
					eb.fn.sum<string | null>('metrics.failed_calls').as('failed_calls'),
					sql<number | null>`
						${eb.fn.sum('metrics.duration_sample_sum_us')} / nullif(${eb.fn.sum('metrics.duration_sample_count')}, 0)::double precision / 1000
					`.as('average_duration_ms'),
					sql<number | null>`
						(100 * ${eb.fn.sum('metrics.failed_calls')} / nullif(${eb.fn.sum('metrics.completed_calls')}, 0))::double precision
					`.as('failure_rate'),
					eb.fn.sum<string | null>('metrics.duration_sample_count').as('duration_sample_count'),
					eb.fn.max<Date | null>('metrics.last_observed_at').as('last_observed_at'),
				])
				.groupBy(['fn.logical_key', 'fn.identity_kind', functionReleaseKey]),
		)
		.with('function_display', (db) =>
			db
				.selectFrom(`${TABLES.Function} as fn`)
				.where('fn.project_id', '=', projectId)
				.select(['fn.logical_key', 'fn.identity_kind'])
				.select(functionReleaseKey.as('release_key'))
				.select((eb) => eb.fn.max<string>('fn.id').as('latest_function_id'))
				.groupBy(['fn.logical_key', 'fn.identity_kind', functionReleaseKey]),
		)
		.with('function_statistics', (db) =>
			db
				.selectFrom('function_totals')
				.innerJoin('function_display', (join) =>
					join
						.onRef('function_display.logical_key', '=', 'function_totals.logical_key')
						.onRef('function_display.identity_kind', '=', 'function_totals.identity_kind')
						.onRef('function_display.release_key', '=', 'function_totals.release_key'),
				)
				.innerJoin(
					`${TABLES.Function} as display_function`,
					'display_function.id',
					'function_display.latest_function_id',
				)
				.selectAll('function_totals')
				.select((eb) => [
					eb.fn
						.coalesce('display_function.display_name', 'display_function.binding_name')
						.as('binding_name'),
					eb.fn.coalesce('display_function.display_path', 'display_function.path').as('path'),
					eb
						.ref('display_function.source_range')
						.$castTo<FunctionListItem['source_range']>()
						.as('source_range'),
				]),
		)
		.with(
			(cte) => cte('observed_page').materialized(),
			(db) => {
				let page = db
					.selectFrom('function_statistics')
					.select((eb) => [
						'logical_key',
						'identity_kind',
						'binding_name',
						'path',
						'source_range',
						'last_observed_at',
						'average_duration_ms',
						'release_key',
						eb.fn<string | null>('nullif', ['release_key', eb.val('')]).as('release'),
						eb.cast<string | null>('duration_sample_count', 'text').as('duration_sample_count'),
						eb.cast<string | null>('started_calls', 'text').as('started_calls'),
						eb.cast<string | null>('completed_calls', 'text').as('completed_calls'),
						eb.cast<string | null>('failed_calls', 'text').as('failed_calls'),
						'failure_rate',
						sql<string | null>`${sortValue}::text`.as('sort_value'),
					]);

				if (q) {
					const search = `%${q.replaceAll(/[\\%_]/g, '\\$&')}%`;
					page = page.where((eb) =>
						eb.or([eb('binding_name', 'ilike', search), eb('path', 'ilike', search)]),
					);
				}

				if (named) page = page.where('binding_name', 'is not', null);

				if (after && after.sortValue !== null) {
					page = page.where(observedCursorPredicate(sort, after, sortValue));
				}

				return page
					.orderBy(sql`${sortValue} DESC NULLS LAST`)
					.orderBy('logical_key')
					.orderBy('release_key')
					.limit(limit);
			},
		)
		.with('histogram_cells', (db) =>
			db
				.selectFrom('observed_page as page')
				.innerJoin(`${TABLES.Function} as fn`, (join) =>
					join
						.onRef('fn.logical_key', '=', 'page.logical_key')
						.onRef('fn.identity_kind', '=', 'page.identity_kind')
						.on(sql`${functionReleaseKey} = page.release_key`),
				)
				.innerJoin('metric_rows as metrics', (join) =>
					join
						.onRef('metrics.function_id', '=', 'fn.id')
						.onRef('metrics.project_id', '=', 'fn.project_id'),
				)
				.crossJoinLateral((eb) =>
					sql<{ count: string; ordinality: string }>`
				unnest(${eb.ref('metrics.duration_histogram')}) WITH ORDINALITY
			`.as<'cell'>(sql`cell(count, ordinality)`),
				)
				.select(['fn.logical_key', 'fn.identity_kind'])
				.select(functionReleaseKey.as('release_key'))
				.select((eb) => [
					eb(eb.cast<number>('cell.ordinality', 'integer'), '-', 1).as('index'),
					eb.fn.sum<string>('cell.count').as('count'),
				])
				.where('cell.count', '>', '0')
				.groupBy(['fn.logical_key', 'fn.identity_kind', functionReleaseKey, 'cell.ordinality']),
		)
		.with('histogram_totals', (db) =>
			db
				.selectFrom('histogram_cells')
				.select(['logical_key', 'identity_kind', 'release_key', 'index'])
				.select(
					sql<string>`sum(count) OVER (PARTITION BY logical_key, identity_kind, release_key ORDER BY index)`.as(
						'cumulative',
					),
				)
				.select(
					sql<string>`sum(count) OVER (PARTITION BY logical_key, identity_kind, release_key)`.as(
						'total',
					),
				),
		)
		.with('function_p95', (db) =>
			db
				.selectFrom('histogram_totals')
				.distinctOn(['logical_key', 'identity_kind', 'release_key'])
				.select(['logical_key', 'identity_kind', 'release_key'])
				.select('index as p95_bucket')
				.where(sql<boolean>`cumulative::numeric >= total::numeric * 0.95`)
				.orderBy('logical_key')
				.orderBy('identity_kind')
				.orderBy('release_key')
				.orderBy('index'),
		)
		.selectFrom('observed_page')
		.leftJoin('function_p95', (join) =>
			join
				.onRef('function_p95.logical_key', '=', 'observed_page.logical_key')
				.onRef('function_p95.identity_kind', '=', 'observed_page.identity_kind')
				.onRef('function_p95.release_key', '=', 'observed_page.release_key'),
		)
		.select((eb) => [
			'observed_page.logical_key',
			'observed_page.identity_kind',
			'observed_page.binding_name',
			'observed_page.path',
			'observed_page.source_range',
			'observed_page.last_observed_at',
			'observed_page.average_duration_ms',
			eb.ref('function_p95.p95_bucket').$castTo<number | null>().as('p95_bucket'),
			'observed_page.release_key',
			'observed_page.release',
			'observed_page.duration_sample_count',
			'observed_page.started_calls',
			'observed_page.completed_calls',
			'observed_page.failed_calls',
			'observed_page.failure_rate',
			'observed_page.sort_value',
		])
		.execute();
};

const selectUnobservedFunctionRows = async (
	database: Kysely<DB>,
	input: ListFunctionsInput,
	limit: number,
): Promise<FunctionListRow[]> => {
	const { projectId, organizationId, q, named, after } = input;

	let query = database
		.with(
			(cte) => cte('metric_rows').materialized(),
			() => functionMetricSource(database, input),
		)
		.with('observed_identities', (db) =>
			db
				.selectFrom('metric_rows as metrics')
				.innerJoin(`${TABLES.Function} as fn`, (join) =>
					join
						.onRef('fn.id', '=', 'metrics.function_id')
						.onRef('fn.project_id', '=', 'metrics.project_id'),
				)
				.select(['fn.logical_key', 'fn.identity_kind'])
				.select(functionReleaseKey.as('release_key'))
				.distinct(),
		)
		.with('identities', (db) =>
			db
				.selectFrom(`${TABLES.Function} as fn`)
				.innerJoin(TABLES.Project, 'project.id', 'fn.project_id')
				.where('fn.project_id', '=', projectId)
				.where('project.organization_id', '=', organizationId)
				.select(['fn.logical_key', 'fn.identity_kind'])
				.select(functionReleaseKey.as('release_key'))
				.select((eb) => eb.fn.max<string>('fn.id').as('latest_function_id'))
				.groupBy(['fn.logical_key', 'fn.identity_kind', functionReleaseKey]),
		)
		.selectFrom('identities')
		.innerJoin(
			`${TABLES.Function} as display_function`,
			'display_function.id',
			'identities.latest_function_id',
		)
		.leftJoin('observed_identities', (join) =>
			join
				.onRef('observed_identities.logical_key', '=', 'identities.logical_key')
				.onRef('observed_identities.identity_kind', '=', 'identities.identity_kind')
				.onRef('observed_identities.release_key', '=', 'identities.release_key'),
		)
		.where('observed_identities.logical_key', 'is', null)
		.select((eb) => [
			'identities.logical_key',
			'identities.identity_kind',
			'identities.release_key',
			eb.fn
				.coalesce('display_function.display_name', 'display_function.binding_name')
				.as('binding_name'),
			eb.fn.coalesce('display_function.display_path', 'display_function.path').as('path'),
			eb
				.ref('display_function.source_range')
				.$castTo<FunctionListItem['source_range']>()
				.as('source_range'),
			sql<Date | null>`null`.as('last_observed_at'),
			sql<number | null>`null`.as('average_duration_ms'),
			sql<number | null>`null`.as('p95_bucket'),
			eb.fn<string | null>('nullif', ['identities.release_key', eb.val('')]).as('release'),
			sql<string | null>`null`.as('duration_sample_count'),
			sql<string | null>`null`.as('started_calls'),
			sql<string | null>`null`.as('completed_calls'),
			sql<string | null>`null`.as('failed_calls'),
			sql<number | null>`null`.as('failure_rate'),
			sql<string | null>`null`.as('sort_value'),
		]);

	if (q) {
		const search = `%${q.replaceAll(/[\\%_]/g, '\\$&')}%`;
		query = query.where((eb) =>
			eb.or([
				eb(
					eb.fn.coalesce('display_function.display_name', 'display_function.binding_name'),
					'ilike',
					search,
				),
				eb(
					eb.fn.coalesce('display_function.display_path', 'display_function.path'),
					'ilike',
					search,
				),
			]),
		);
	}

	if (named) {
		query = query.where((eb) =>
			eb(
				eb.fn.coalesce('display_function.display_name', 'display_function.binding_name'),
				'is not',
				null,
			),
		);
	}

	if (after) {
		query = query.where(sql<boolean>`
			(identities.logical_key, identities.release_key) > (${after.logicalKey}, ${after.release})
		`);
	}

	return query
		.orderBy('identities.logical_key')
		.orderBy('identities.release_key')
		.limit(limit)
		.execute();
};

export const listFunctions = async (
	database: Kysely<DB>,
	input: ListFunctionsInput,
): Promise<FunctionListPayload> => {
	const { projectId, environment, range, sort, q, from, to, after } = input;
	const probeSize = FUNCTION_LIST_PAGE_SIZE + 1;
	const pagingUnobserved = input.activity === 'unobserved' || after?.sortValue === null;

	const observed = pagingUnobserved
		? []
		: await selectObservedFunctionRows(database, input, probeSize);

	const needUnobserved =
		input.activity !== 'observed' && (pagingUnobserved || observed.length < probeSize);

	const unobserved = needUnobserved
		? await selectUnobservedFunctionRows(
				database,
				{ ...input, after: pagingUnobserved ? after : null },
				probeSize - observed.length,
			)
		: [];

	const rows = [...observed, ...unobserved];
	const page = rows.slice(0, FUNCTION_LIST_PAGE_SIZE);
	const lastItem = page.at(-1);

	const items = await attachCallsPerExecution(
		page.map(({ p95_bucket, sort_value: _, release_key: _release, ...item }) => {
			const p95 = functionMetricsQuantileDuration(p95_bucket === null ? null : Number(p95_bucket));

			return { ...item, p95_duration_ms: p95.duration_ms, p95_overflow: p95.overflow };
		}),
		input,
	);

	let nextCursor: string | null = null;

	if (rows.length > FUNCTION_LIST_PAGE_SIZE && lastItem) {
		nextCursor = encodeJsonBase64Url({
			projectId,
			environment,
			range,
			sort,
			q,
			named: input.named,
			activity: input.activity,
			executionTypeId: input.executionTypeId ?? '',
			from: from.toISOString(),
			to: to.toISOString(),
			sortValue: lastItem.sort_value,
			logicalKey: lastItem.logical_key,
			release: lastItem.release ?? '',
		} satisfies FunctionListCursor);
	}

	return { items, from, to, next_cursor: nextCursor };
};
