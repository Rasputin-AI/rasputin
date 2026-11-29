import { DiscordProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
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

const { guard, plugin } = userPlugin;
export const patchProjectDiscordHandler = new Elysia().use(plugin).patch(
	'/:projectId/discord',
	async ({ body, params, session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const project = await db
			.selectFrom(TABLES.Project)
			.selectAll()
			.where('id', '=', params.projectId)
			.where('organization_id', '=', organizationId)
			.executeTakeFirst();

		if (!project) {
			return res.notFound('Project not found');
		}

		if (!body.channel_id) {
			await ProjectIntegrations.deleteDiscordByProjectId(params.projectId, contextId);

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
			projectId: params.projectId,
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
