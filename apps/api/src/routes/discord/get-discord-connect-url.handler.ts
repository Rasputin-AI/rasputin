import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { API_ORIGIN } from '~core/origin';
import env from '~env';
import { Discord } from '~integrations/server';

const reqDTO = t.Object({
	returnTo: t.String(),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = userPlugin;
export const getDiscordConnectUrlHandler = new Elysia().use(plugin).get(
	'/connectUrl',
	async ({ session, userId, query, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.discord) {
			return res.badRequest('Discord is not configured');
		}

		const state = Discord.createDiscordConnectState({
			organizationId,
			userId,
			returnTo: query.returnTo,
		});

		const url = Discord.getDiscordConnectUrl(state, `${API_ORIGIN}/discord/callback`);

		return res.ok({ url });
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
