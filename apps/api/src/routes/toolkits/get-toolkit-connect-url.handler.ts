import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { API_ORIGIN } from '~core/origin';
import env from '~env';
import { Composio, UnknownToolkitError } from '~integrations/server';

const DISPLAY_NAME_MAX_LENGTH = 80;

const reqDTO = t.Object({
	toolkit: t.String(),
	displayName: t.String({ minLength: 1, maxLength: DISPLAY_NAME_MAX_LENGTH }),
	returnTo: t.String(),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = userPlugin;
export const getToolkitConnectUrlHandler = new Elysia().use(plugin).get(
	'/connectUrl',
	async ({ session, userId, query, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.composio) {
			return res.badRequest('Investigation tools are not configured');
		}

		const toolkitSlug = query.toolkit.trim();
		const displayName = query.displayName.trim();
		if (!toolkitSlug) {
			return res.badRequest('Unknown toolkit');
		}

		if (!displayName) {
			return res.badRequest('Name is required');
		}

		try {
			const state = Composio.createConnectState({
				organizationId,
				userId,
				toolkitSlug,
				displayName,
				returnTo: query.returnTo,
			});

			const url = await Composio.createConnectLink({
				organizationId,
				toolkitSlug,
				callbackUrl: `${API_ORIGIN}/toolkits/callback?state=${encodeURIComponent(state)}`,
			});

			return res.ok({ url });
		} catch (error) {
			if (error instanceof UnknownToolkitError) {
				return res.badRequest('Unknown toolkit');
			}

			throw error;
		}
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
