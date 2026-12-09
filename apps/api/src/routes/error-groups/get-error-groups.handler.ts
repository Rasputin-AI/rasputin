import { Environment, ErrorGroupListItemSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { readEnvironmentStats } from '~core/lib/read-environment-stats';
import { db } from '~db';
import {
	decodeErrorGroupListCursor,
	encodeErrorGroupListCursor,
} from './lib/error-group-list-cursor';

const PAGE_SIZE = 20;

const reqDTO = t.Object({
	environment: Environment,
	cursor: t.Optional(t.String()),
	project_ids: t.Optional(t.String()),
});

const resDTO = t.Object({
	items: t.Array(ErrorGroupListItemSchema),
	next_cursor: t.Union([t.String(), t.Null()]),
});

const { guard, plugin } = organizationPlugin;
export const getErrorGroupsHandler = new Elysia().use(plugin).get(
	'/',
	async ({ organizationId, res, query }) => {
		const cursor = query.cursor ? decodeErrorGroupListCursor(query.cursor) : null;
		if (query.cursor && !cursor) {
			return res.badRequest('Invalid cursor');
		}

		if (cursor && cursor.environment !== query.environment) {
			return res.badRequest('Invalid cursor');
		}

		let listQuery = db
			.selectFrom(TABLES.ErrorGroup)
			.innerJoin(TABLES.Project, 'project.id', 'error_groups.project_id')
			.select([
				'error_groups.id',
				'error_groups.project_id',
				'project.name as project_name',
				'error_groups.headline',
				'error_groups.message',
				'error_groups.classification',
				'error_groups.resolution_state',
				'error_groups.resolved_via',
				'error_groups.pending_resolution_type',
				'error_groups.created_at',
				'error_groups.environment_stats',
			])
			.where('error_groups.organization_id', '=', organizationId)
			.where('error_groups.resolution_state', '=', 'open')
			.where('error_groups.classification', '=', 'valid')
			.where('error_groups.triaged_at', 'is not', null)
			.where((eb) =>
				eb.exists(
					eb
						.selectFrom(TABLES.Occurrence)
						.select('id')
						.whereRef('occurrences.error_group_id', '=', 'error_groups.id')
						.where('occurrences.environment', '=', query.environment),
				),
			);

		const projectIds = query.project_ids?.split(',').filter(Boolean) ?? [];
		if (projectIds.length > 0) {
			listQuery = listQuery.where('error_groups.project_id', 'in', projectIds);
		}

		if (cursor) {
			const { createdAt, id } = cursor;
			listQuery = listQuery.where((eb) =>
				eb.or([
					eb('error_groups.created_at', '<', createdAt),
					eb.and([eb('error_groups.created_at', '=', createdAt), eb('error_groups.id', '<', id)]),
				]),
			);
		}

		const rows = await listQuery
			.orderBy('error_groups.created_at', 'desc')
			.orderBy('error_groups.id', 'desc')
			.limit(PAGE_SIZE + 1)
			.execute();

		const hasMore = rows.length > PAGE_SIZE;
		const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
		const last = items.at(-1);

		return res.ok({
			items: items.map(({ environment_stats, ...item }) => {
				const stats = readEnvironmentStats(environment_stats, query.environment);
				return {
					...item,
					occurrence_count: stats?.count ?? null,
					last_seen_at: stats?.last_seen_at ?? null,
				};
			}),
			next_cursor:
				hasMore && last
					? encodeErrorGroupListCursor({
							createdAt: last.created_at,
							id: last.id,
							environment: query.environment,
						})
					: null,
		});
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
