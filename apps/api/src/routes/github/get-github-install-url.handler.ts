import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { Github } from '~integrations/server';

const reqDTO = t.Object({
	returnTo: t.String(),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = organizationPlugin;
export const getGithubInstallUrlHandler = new Elysia().use(plugin).get(
	'/installUrl',
	async ({ organizationId, userId, query, res }) => {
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
