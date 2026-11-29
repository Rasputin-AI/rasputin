import { ProjectApiKeySummary, ProjectDsnSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import { formatProjectDsn } from './lib/format-project-dsn';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	dsns: t.Array(ProjectDsnSummary),
	apiKeys: t.Array(ProjectApiKeySummary),
});

const { guard, plugin } = userPlugin;
export const getProjectSettingsHandler = new Elysia().use(plugin).get(
	'/:projectId/settings',
	async ({ params, session, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const projectId = params.projectId;

		const [dsnRows, apiKeys] = await Promise.all([
			db
				.selectFrom(TABLES.ProjectDsn)
				.select(['id', 'public_key', 'created_at'])
				.where('project_id', '=', projectId)
				.orderBy('created_at', 'asc')
				.execute(),
			db
				.selectFrom(TABLES.ProjectApiKey)
				.select(['id', 'name', 'created_at'])
				.where('project_id', '=', projectId)
				.orderBy('created_at', 'asc')
				.execute(),
		]);

		if (dsnRows.length === 0) {
			return res.notFound('DSN not found');
		}

		return res.ok({
			dsns: dsnRows.map((row) => ({
				id: row.id,
				dsn: formatProjectDsn(row.public_key, projectId),
				created_at: row.created_at,
			})),
			apiKeys,
		});
	},
	{ ...guard, params: paramsDTO, response: res(resDTO) },
);
