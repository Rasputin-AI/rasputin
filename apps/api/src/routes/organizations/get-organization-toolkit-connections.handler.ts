import { OrganizationToolkitConnectionSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { OrganizationToolkitConnections } from '~db/services';
import env from '~env';
import { Composio } from '~integrations/server';

const resDTO = t.Object({
	connections: t.Array(OrganizationToolkitConnectionSummary),
});

const { guard, plugin } = userPlugin;
export const getOrganizationToolkitConnectionsHandler = new Elysia().use(plugin).get(
	'/toolkitConnections',
	async ({ session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const rows = await OrganizationToolkitConnections.listByOrganizationId(
			organizationId,
			contextId,
		);

		const catalog = env.features.composio
			? await Promise.all(
					rows.map((row) => Composio.findInvestigationToolkit(row.toolkit_slug).catch(() => null)),
				)
			: rows.map(() => null);

		return res.ok({
			connections: rows.map((row, index) => {
				const item = catalog[index];
				return {
					id: row.id,
					toolkit_slug: row.toolkit_slug,
					display_name: row.display_name,
					toolkit_name: item?.name ?? row.toolkit_slug,
					description: item?.description ?? null,
					logo_url: item?.logo_url ?? null,
				};
			}),
		});
	},
	{ ...guard, response: res(resDTO) },
);
