import { ProjectSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	project: ProjectSchema,
});

const { guard, plugin } = userPlugin;
export const getProjectHandler = new Elysia().use(plugin).get(
	'/:projectId',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { projectId } = params;

		logger.info('Getting project', contextId, { projectId });

		const project = await db
			.selectFrom(TABLES.Project)
			.selectAll()
			.where('id', '=', projectId)
			.where('organization_id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		if (!project) return res.notFound('Project not found');

		logger.info('Project found', contextId, { project });

		return res.ok({ project });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
