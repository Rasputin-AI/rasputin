import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { OrganizationToolkitConnections } from '~db/services';
import env from '~env';
import { Composio } from '~integrations/server';

const reqDTO = t.Object({
	connectionId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteToolkitConnectionHandler = new Elysia().use(plugin).delete(
	'/connections/:connectionId',
	async ({ params, session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.composio) {
			return res.badRequest('Investigation tools are not configured');
		}

		const connection = await OrganizationToolkitConnections.getById(
			params.connectionId,
			organizationId,
			contextId,
		);

		if (!connection) {
			return res.notFound('Toolkit connection not found');
		}

		try {
			await Composio.deleteConnectedAccount(connection.composio_connected_account_id);
		} catch (error) {
			logger.error('Failed to delete Composio connected account', contextId, {
				connectionId: connection.id,
				error: error instanceof Error ? error.message : String(error),
			});
		}

		const deleted = await OrganizationToolkitConnections.deleteById(
			connection.id,
			organizationId,
			contextId,
		);

		if (!deleted) {
			return res.notFound('Toolkit connection not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
