import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { Github } from '~integrations/server';

const reqDTO = t.Object({
	returnTo: t.String(),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = userPlugin;
export const getGithubInstallUrlHandler = new Elysia().use(plugin).get(
	'/installUrl',
	async ({ session, userId, query, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const state = Github.createGithubConnectState({
			organizationId,
			userId,
			returnTo: query.returnTo,
		});

		const url = Github.getGithubInstallUrl(state);

		return res.ok({ url });
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
