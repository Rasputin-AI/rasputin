import { ProjectContext } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { loadProjectContext } from './lib/load-project-context';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const { guard, plugin } = projectPlugin;
export const getProjectContextHandler = new Elysia().use(plugin).get(
	'/:projectId/context',
	async ({ projectId, organizationId, res, contextId }) => {
		return res.ok(await loadProjectContext(projectId, organizationId, contextId));
	},
	{ ...guard, params: paramsDTO, response: res(ProjectContext) },
);
