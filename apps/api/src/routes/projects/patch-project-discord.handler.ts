import { DiscordProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { DiscordGuildConnections, ProjectIntegrations } from '~db/services';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const bodyDTO = t.Object({
	channel_id: t.Union([t.String(), t.Null()]),
});

const resDTO = t.Object({
	discordIntegration: t.Union([DiscordProjectIntegrationSchema, t.Null()]),
});

const { guard, plugin } = projectPlugin;
export const patchProjectDiscordHandler = new Elysia().use(plugin).patch(
	'/:projectId/discord',
	async ({ body, projectId, organizationId, res, contextId }) => {
		if (!body.channel_id) {
			await ProjectIntegrations.deleteDiscordByProjectId(projectId, contextId);

			return res.ok({ discordIntegration: null });
		}

		if (!/^\d+$/.test(body.channel_id)) {
			return res.badRequest('Invalid channel ID');
		}

		const connections = await DiscordGuildConnections.listByOrganizationId(
			organizationId,
			contextId,
		);

		// In the future, we might support multiple Discord connections, but for now we only support one
		// If we need to support multiple connections, we can change this by processing the connections array, not just the first one
		const connection = connections[0];

		if (!connection) {
			return res.badRequest('Discord is not connected for this organization');
		}

		const discordIntegration = (await ProjectIntegrations.upsertDiscord({
			projectId,
			guildId: connection.id,
			config: {
				channel_id: body.channel_id,
			},
			contextId,
		})) as DiscordProjectIntegrationSchema;

		return res.ok({ discordIntegration });
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
