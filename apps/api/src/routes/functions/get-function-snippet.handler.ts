import { CodeSnippetResult } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { db } from '~db';
import { loadFunctionSnippet } from './lib/load-function-snippet';

const reqParamsDTO = t.Object({
	projectId: t.String(),
	logicalKey: t.String({ pattern: '^[0-9a-f]{64}$' }),
});

const reqQueryDTO = t.Object({
	release: t.String({ pattern: '^[0-9a-f]{7,40}$' }),
});

const { guard, plugin } = userPlugin;
export const getFunctionSnippetHandler = new Elysia().use(plugin).get(
	'/:projectId/:logicalKey/snippet',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) return res.badRequest('No organization selected');
		const organizationId = session.activeOrganizationId;

		const result = await loadFunctionSnippet(db, {
			...params,
			...query,
			organizationId,
			contextId,
		});

		if (result.reason === 'function_not_found') return res.notFound('Function not found');

		return res.ok(result);
	},
	{
		...guard,
		params: reqParamsDTO,
		query: reqQueryDTO,
		response: res(CodeSnippetResult),
	},
);
