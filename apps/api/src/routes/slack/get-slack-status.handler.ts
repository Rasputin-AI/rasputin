import { SlackInstallationSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { SlackInstallations } from '~db/services';

const resDTO = t.Object({
	connected: t.Boolean(),
	connections: t.Array(SlackInstallationSummary),
});

const { guard, plugin } = userPlugin;
export const getSlackStatusHandler = new Elysia().use(plugin).get(
	'/status',
	async ({ session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const rows = await SlackInstallations.listByOrganizationId(organizationId, contextId);
		const connections = rows.map((row) => ({
			id: row.id,
			team_id: row.team_id,
			team_name: row.team_name,
		}));

		return res.ok({
			connected: connections.length > 0,
			connections,
		});
	},
	{ ...guard, response: res(resDTO) },
);
