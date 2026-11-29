import { ProjectToolkitBindingSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { ProjectToolkitBindings } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	bindings: t.Array(ProjectToolkitBindingSummary),
});

const { guard, plugin } = userPlugin;
export const getProjectToolkitBindingsHandler = new Elysia().use(plugin).get(
	'/:projectId/toolkitBindings',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const bindings = await ProjectToolkitBindings.listByProjectId(params.projectId, contextId);
		return res.ok({ bindings });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
