import { ProjectContext } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { loadProjectContext } from './lib/load-project-context';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const { guard, plugin } = userPlugin;
export const getProjectContextHandler = new Elysia().use(plugin).get(
	'/:projectId/context',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		return res.ok(
			await loadProjectContext(params.projectId, session.activeOrganizationId, contextId),
		);
	},
	{ ...guard, params: paramsDTO, response: res(ProjectContext) },
);
