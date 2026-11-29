import { ProjectToolkitBindingSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { OrganizationToolkitConnections, ProjectToolkitBindings } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
	connectionId: t.String(),
});

const resDTO = t.Object({
	binding: ProjectToolkitBindingSummary,
});

const { guard, plugin } = userPlugin;
export const putProjectToolkitBindingHandler = new Elysia().use(plugin).put(
	'/:projectId/toolkitBindings/:connectionId',
	async ({ session, res, params, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const connection = await OrganizationToolkitConnections.getById(
			params.connectionId,
			organizationId,
			contextId,
		);

		if (!connection) {
			return res.notFound('Toolkit connection not found');
		}

		const binding = await ProjectToolkitBindings.bind({
			projectId: params.projectId,
			connectionId: connection.id,
			contextId,
		});

		if (!binding) {
			return res.serverError('Failed to bind toolkit connection');
		}

		return res.ok({ binding });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
