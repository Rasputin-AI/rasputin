import { ProjectToolkitBindingSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { ProjectToolkitBindings } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	bindings: t.Array(ProjectToolkitBindingSummary),
});

const { guard, plugin } = projectPlugin;
export const getProjectToolkitBindingsHandler = new Elysia().use(plugin).get(
	'/:projectId/toolkitBindings',
	async ({ projectId, res, contextId }) => {
		const bindings = await ProjectToolkitBindings.listByProjectId(projectId, contextId);
		return res.ok({ bindings });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
