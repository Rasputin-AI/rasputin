import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const reqDTO = t.Object({
	projectId: t.String(),
	apiKeyId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = projectPlugin;
export const deleteProjectApiKeyHandler = new Elysia().use(plugin).delete(
	'/:projectId/apiKeys/:apiKeyId',
	async ({ params, projectId, res }) => {
		const { apiKeyId } = params;

		const { count } = await db
			.selectFrom(TABLES.ProjectApiKey)
			.select((eb) => eb.fn.countAll<number>().as('count'))
			.where('project_id', '=', projectId)
			.executeTakeFirstOrThrow();

		if (count <= 1) {
			return res.badRequest('Cannot delete the last API key for a project');
		}

		const deleted = await db
			.deleteFrom(TABLES.ProjectApiKey)
			.where('id', '=', apiKeyId)
			.where('project_id', '=', projectId)
			.returning('id')
			.executeTakeFirst();

		if (!deleted) {
			return res.notFound('API key not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
