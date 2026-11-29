import { Environment, ExecutionTypeListPayload } from '@schemas';
import { Elysia, t } from 'elysia';
import { sql } from 'kysely';
import { res, userPlugin } from '@/plugins';
import { EXECUTION_TYPE_LIST_PAGE_SIZE, TABLES } from '~core/constants';
import { db } from '~db';
import { annotateExecutionTypes } from './lib/annotate-execution-types';
import {
	decodeExecutionTypeListCursor,
	encodeExecutionTypeListCursor,
	whereExecutionTypeAfterCursor,
} from './lib/execution-type-list-cursor';

const { guard, plugin } = userPlugin;
export const getExecutionTypesHandler = new Elysia().use(plugin).get(
	'/:projectId',
	async ({ session, res, params, query }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const cursor = query.cursor ? decodeExecutionTypeListCursor(query.cursor) : null;
		if (query.cursor && !cursor) return res.badRequest('Invalid cursor');
		if (cursor && cursor.environment !== query.environment) return res.badRequest('Invalid cursor');

		const organizationId = session.activeOrganizationId;
		const projectId = params.projectId;

		let listQuery = db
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
			.where('environment', '=', query.environment);

		if (query.q?.trim()) {
			listQuery = listQuery.where('execution_key', 'ilike', `%${query.q.trim()}%`);
		}
		if (cursor) {
			listQuery = listQuery.where((eb) => whereExecutionTypeAfterCursor(eb, cursor));
		}

		const rows = await listQuery
			.orderBy(sql`last_seen_at DESC NULLS LAST`)
			.orderBy('execution_key', 'desc')
			.orderBy('environment', 'desc')
			.limit(EXECUTION_TYPE_LIST_PAGE_SIZE)
			.execute();

		const last = rows.at(-1);
		return res.ok({
			items: await annotateExecutionTypes(rows, { projectId, organizationId }),
			next_cursor:
				rows.length === EXECUTION_TYPE_LIST_PAGE_SIZE && last
					? encodeExecutionTypeListCursor({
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
		}),
		response: res(ExecutionTypeListPayload),
	},
);
