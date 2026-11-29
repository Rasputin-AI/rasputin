import { ToolkitCatalogItem } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import env from '~env';
import { Composio } from '~integrations/server';

const reqDTO = t.Object({
	search: t.Optional(t.String()),
	cursor: t.Optional(t.String()),
});

const resDTO = t.Object({
	items: t.Array(ToolkitCatalogItem),
	next_cursor: t.Union([t.String(), t.Null()]),
});

const { guard, plugin } = userPlugin;
export const getToolkitCatalogHandler = new Elysia().use(plugin).get(
	'/catalog',
	async ({ session, query, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.composio) {
			return res.ok({ items: [], next_cursor: null });
		}

		return res.ok(
			await Composio.listToolkits({
				search: query.search,
				cursor: query.cursor,
			}),
		);
	},
	{ ...guard, query: reqDTO, response: res(resDTO) },
);
