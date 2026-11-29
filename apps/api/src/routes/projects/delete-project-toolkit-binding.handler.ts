import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { ProjectToolkitBindings } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
	connectionId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteProjectToolkitBindingHandler = new Elysia().use(plugin).delete(
	'/:projectId/toolkitBindings/:connectionId',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const deleted = await ProjectToolkitBindings.unbind(
			params.projectId,
			params.connectionId,
			contextId,
		);

		if (!deleted) {
			return res.notFound('Toolkit binding not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
