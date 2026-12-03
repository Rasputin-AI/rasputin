import { ProjectSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	project: ProjectSchema,
});

const { guard, plugin } = projectPlugin;
export const getProjectHandler = new Elysia().use(plugin).get(
	'/:projectId',
	async ({ projectId, res, contextId }) => {
		logger.info('Getting project', contextId, { projectId });

		const project = await db
			.selectFrom(TABLES.Project)
			.selectAll()
			.where('id', '=', projectId)
			.executeTakeFirst();

		if (!project) return res.notFound('Project not found');

		logger.info('Project found', contextId, { project });

		return res.ok({ project });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
