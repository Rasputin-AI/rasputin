import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { DiscordGuildConnections } from '~db/services';
import { Discord } from '~integrations/server';

const reqDTO = t.Object({
	connectionId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteDiscordConnectionHandler = new Elysia().use(plugin).delete(
	'/connections/:connectionId',
	async ({ params, session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const connection = await DiscordGuildConnections.getById(
			params.connectionId,
			organizationId,
			contextId,
		);

		if (!connection) {
			return res.notFound('Discord connection not found');
		}

		const guildId = connection.guild_id;

		try {
			await Discord.leaveGuild(guildId);
		} catch (error) {
			logger.error('Failed to remove Discord bot from guild', contextId, {
				connectionId: connection.id,
				guildId,
				error: error instanceof Error ? error.message : String(error),
			});

			return res.serverError('Failed to disconnect Discord server');
		}

		const deleted = await DiscordGuildConnections.deleteById(
			connection.id,
			organizationId,
			contextId,
		);

		if (!deleted) {
			return res.notFound('Discord connection not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
