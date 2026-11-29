import { Elysia, t } from 'elysia';
import { redirectToWeb } from '@/lib';
import { userPlugin } from '@/plugins';
import { ROUTES } from '~core/constants';
import { logger } from '~core/logger';
import { DiscordGuildConnections, Organizations } from '~db/services';
import env from '~env';
import { Discord } from '~integrations/server';

const reqDTO = t.Object({
	code: t.Optional(t.String()),
	error: t.Optional(t.String()),
	guild_id: t.Optional(t.String()),
	permissions: t.Optional(t.String()),
	state: t.Optional(t.String()),
});

const { guard, plugin } = userPlugin;
export const discordCallbackHandler = new Elysia().use(plugin).get(
	'/callback',
	async ({ query, set, contextId }) => {
		let returnTo = ROUTES.web.dashboard.root;

		if (!env.features.discord) {
			redirectToWeb(set, returnTo, {
				discord: 'error',
				discord_error: 'Discord is not configured',
			});
			return;
		}

		if (!query.state) {
			redirectToWeb(set, returnTo, { discord: 'error', discord_error: 'Missing state' });
			return;
		}

		const state = Discord.parseDiscordConnectState(query.state);
		if (!state) {
			redirectToWeb(set, returnTo, { discord: 'error', discord_error: 'Invalid or expired state' });
			return;
		}

		returnTo = state.returnTo;

		if (query.error) {
			redirectToWeb(set, returnTo, {
				discord: 'error',
				discord_error: 'Discord connection was cancelled or denied',
			});
			return;
		}

		const isMember = await Organizations.isOrganizationMember(
			state.organizationId,
			state.userId,
			contextId,
		);

		if (!isMember) {
			redirectToWeb(set, returnTo, {
				discord: 'error',
				discord_error: 'Not a member of this organization',
			});
			return;
		}

		if (!query.guild_id) {
			redirectToWeb(set, returnTo, {
				discord: 'error',
				discord_error: 'Discord connection was cancelled or not completed',
			});
			return;
		}

		if (!/^\d+$/.test(query.guild_id)) {
			redirectToWeb(set, returnTo, { discord: 'error', discord_error: 'Invalid guild ID' });
			return;
		}

		try {
			const guild = await Discord.getGuild(query.guild_id);

			if (!guild) {
				logger.error('Discord guild is missing or bot is not in the server', contextId, {
					guildId: query.guild_id,
					organizationId: state.organizationId,
				});
				redirectToWeb(set, returnTo, {
					discord: 'error',
					discord_error: 'Could not verify Discord server access',
				});
				return;
			}

			await DiscordGuildConnections.upsert({
				organizationId: state.organizationId,
				guildId: query.guild_id,
				contextId,
			});

			redirectToWeb(set, returnTo, { discord: 'connected' });
		} catch (caughtError) {
			logger.error('Failed to connect Discord guild', contextId, {
				error: caughtError instanceof Error ? caughtError.message : String(caughtError),
				guildId: query.guild_id,
				organizationId: state.organizationId,
			});
			redirectToWeb(set, returnTo, {
				discord: 'error',
				discord_error: 'Failed to connect Discord',
			});
		}
	},
	{ ...guard, query: reqDTO },
);
