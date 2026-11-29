import { DiscordGuildConnectionSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { DiscordGuildConnections } from '~db/services';
import { Discord } from '~integrations/server';

const resDTO = t.Object({
	connected: t.Boolean(),
	connections: t.Array(DiscordGuildConnectionSummary),
});

const { guard, plugin } = userPlugin;
export const getDiscordStatusHandler = new Elysia().use(plugin).get(
	'/status',
	async ({ session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const rows = await DiscordGuildConnections.listByOrganizationId(organizationId, contextId);
		const connections = [];

		for (const row of rows) {
			const guildId = String(row.guild_id);

			try {
				const guild = await Discord.getGuild(guildId);
				if (!guild) {
					logger.warning('Removing stale Discord guild connection', contextId, {
						discordGuildConnectionId: row.id,
						guildId,
					});

					await DiscordGuildConnections.deleteById(row.id, organizationId, contextId);
					continue;
				}

				connections.push({
					id: row.id,
					guild_id: guildId,
					guild_name: guild.name,
					icon_url: Discord.getGuildIconUrl(guild.id, guild.icon),
				});
			} catch (error) {
				logger.error('Failed to fetch Discord guild', contextId, {
					discordGuildConnectionId: row.id,
					guildId,
					error: error instanceof Error ? error.message : String(error),
				});
			}
		}

		return res.ok({
			connected: connections.length > 0,
			connections,
		});
	},
	{ ...guard, response: res(resDTO) },
);
