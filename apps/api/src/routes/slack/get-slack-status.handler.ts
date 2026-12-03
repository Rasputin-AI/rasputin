import { SlackInstallationSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { SlackInstallations } from '~db/services';

const resDTO = t.Object({
	connected: t.Boolean(),
	connections: t.Array(SlackInstallationSummary),
});

const { guard, plugin } = organizationPlugin;
export const getSlackStatusHandler = new Elysia().use(plugin).get(
	'/status',
	async ({ organizationId, res, contextId }) => {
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
