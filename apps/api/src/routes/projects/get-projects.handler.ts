import { ProjectSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const reqDTO = t.Object({
	summary: t.Optional(t.Boolean()),
});

const ProjectSummarySchema = t.Object({
	id: t.String(),
	name: t.String(),
});

const resDTO = t.Array(t.Union([ProjectSchema, ProjectSummarySchema]));

const { guard, plugin } = userPlugin;
export const getProjectsHandler = new Elysia().use(plugin).get(
	'/',
	async ({ session, res, query }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		if (query.summary) {
			const projects = await db
				.selectFrom(TABLES.Project)
				.select(['id', 'name'])
				.where('organization_id', '=', session.activeOrganizationId)
				.orderBy('name', 'asc')
				.execute();

			return res.ok(projects);
		}

		const projects = await db
			.selectFrom(TABLES.Project)
			.selectAll()
			.where('organization_id', '=', session.activeOrganizationId)
			.execute();

		return res.ok(projects);
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
