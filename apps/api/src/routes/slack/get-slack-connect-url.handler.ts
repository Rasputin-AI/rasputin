import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { API_ORIGIN } from '~core/origin';
import env from '~env';
import { Slack } from '~integrations/server';

const reqDTO = t.Object({
	returnTo: t.String(),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = userPlugin;
export const getSlackConnectUrlHandler = new Elysia().use(plugin).get(
	'/connectUrl',
	async ({ session, userId, query, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.slack) {
			return res.badRequest('Slack is not configured');
		}

		const state = Slack.createSlackConnectState({
			organizationId,
			userId,
			returnTo: query.returnTo,
		});

		const url = Slack.getSlackConnectUrl(state, `${API_ORIGIN}/slack/callback`);

		return res.ok({ url });
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
