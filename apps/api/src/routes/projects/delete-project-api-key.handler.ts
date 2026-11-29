import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const reqDTO = t.Object({
	projectId: t.String(),
	apiKeyId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteProjectApiKeyHandler = new Elysia().use(plugin).delete(
	'/:projectId/apiKeys/:apiKeyId',
	async ({ params, session, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { projectId, apiKeyId } = params;

		const { count } = await db
			.selectFrom(TABLES.ProjectApiKey)
			.select((eb) => eb.fn.countAll<number>().as('count'))
			.where('project_id', '=', projectId)
			.executeTakeFirstOrThrow();

		if (count <= 1) {
			return res.badRequest('Cannot delete the last API key for a project');
		}

		await db.deleteFrom(TABLES.ProjectApiKey).where('id', '=', apiKeyId).execute();

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
