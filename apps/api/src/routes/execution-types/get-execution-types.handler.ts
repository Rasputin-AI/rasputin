import { Environment, ExecutionTypeListPayload, FunctionListSort } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { EXECUTION_TYPE_LIST_PAGE_SIZE } from '~core/constants';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { ExecutionMetrics } from '~db/services';
import { annotateExecutionTypes } from './lib/annotate-execution-types';
import {
	decodeExecutionTypeListCursor,
	encodeExecutionTypeListCursor,
} from './lib/execution-type-list-cursor';

const LIST_RANGE = '90d' as const;

const { guard, plugin } = projectPlugin;
export const getExecutionTypesHandler = new Elysia().use(plugin).get(
	'/:projectId',
	async ({ organizationId, projectId, res, query }) => {
		const sort = query.sort ?? 'calls';
		const cursor = query.cursor ? decodeExecutionTypeListCursor(query.cursor) : null;
		if (query.cursor && !cursor) return res.badRequest('Invalid cursor');
		if (cursor && cursor.environment !== query.environment) return res.badRequest('Invalid cursor');
		if (cursor && cursor.sort !== sort) return res.badRequest('Invalid cursor');

		const now = new Date(Math.floor(Date.now() / 60_000) * 60_000);
		const window = resolveFunctionTimeWindow({ range: LIST_RANGE }, now);
		if (!window) return res.badRequest('Invalid time window');

		const rows = await ExecutionMetrics.listTypes({
			organizationId,
			projectId,
			environment: query.environment,
			range: LIST_RANGE,
			from: window.from,
			to: window.to,
			sort,
			q: query.q?.trim(),
			after: cursor,
			limit: EXECUTION_TYPE_LIST_PAGE_SIZE,
		});

		const last = rows.at(-1);
		return res.ok({
			items: await annotateExecutionTypes(rows, { projectId, organizationId }),
			next_cursor:
				rows.length === EXECUTION_TYPE_LIST_PAGE_SIZE && last
					? encodeExecutionTypeListCursor({
							sort,
							sortValue: last.sort_value,
							lastSeenAt: last.last_seen_at,
							executionKey: last.execution_key,
							environment: last.environment,
						})
					: null,
		});
	},
	{
		...guard,
		params: t.Object({ projectId: t.String() }),
		query: t.Object({
			environment: Environment,
			q: t.Optional(t.String()),
			cursor: t.Optional(t.String()),
			sort: t.Optional(FunctionListSort),
		}),
		response: res(ExecutionTypeListPayload),
	},
);
