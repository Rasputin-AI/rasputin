import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { ProjectToolkitBindings } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
	connectionId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = projectPlugin;
export const deleteProjectToolkitBindingHandler = new Elysia().use(plugin).delete(
	'/:projectId/toolkitBindings/:connectionId',
	async ({ projectId, res, params, contextId }) => {
		const deleted = await ProjectToolkitBindings.unbind(projectId, params.connectionId, contextId);

		if (!deleted) {
			return res.notFound('Toolkit binding not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
