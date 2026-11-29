import { ToolkitCapabilities } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import env from '~env';
import { Composio, UnknownToolkitError } from '~integrations/server';

const reqDTO = t.Object({
	toolkit: t.String(),
});

const { guard, plugin } = userPlugin;
export const getToolkitToolsHandler = new Elysia().use(plugin).get(
	'/tools',
	async ({ query, res }) => {
		const toolkitSlug = query.toolkit.trim();
		if (!toolkitSlug) {
			return res.badRequest('Unknown toolkit');
		}

		if (!env.features.composio) {
			return res.badRequest('Investigation tools are not configured');
		}

		try {
			return res.ok(await Composio.listToolkitTools(toolkitSlug));
		} catch (error) {
			if (error instanceof UnknownToolkitError) {
				return res.badRequest('Unknown toolkit');
			}

			throw error;
		}
	},
	{ ...guard, query: reqDTO, response: res(ToolkitCapabilities) },
);
