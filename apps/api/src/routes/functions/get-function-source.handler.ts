import { FunctionSourceLocation } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { db } from '~db';
import { resolveFunctionRepositoryPath } from './lib/resolve-function-repository-path';

const reqParamsDTO = t.Object({
	projectId: t.String(),
	logicalKey: t.String({ pattern: '^[0-9a-f]{64}$' }),
});

const reqQueryDTO = t.Object({
	release: t.String({ pattern: '^[0-9a-f]{7,40}$' }),
});

const { guard, plugin } = userPlugin;
export const getFunctionSourceHandler = new Elysia().use(plugin).get(
	'/:projectId/:logicalKey/source',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) return res.badRequest('No organization selected');
		const organizationId = session.activeOrganizationId;

		const resolved = await resolveFunctionRepositoryPath(db, {
			...params,
			...query,
			organizationId,
			contextId,
		});

		if (resolved.ok === false && resolved.reason === 'function_not_found') {
			return res.notFound('Function not found');
		}

		return res.ok({ path: resolved.ok ? resolved.path : null });
	},
	{
		...guard,
		params: reqParamsDTO,
		query: reqQueryDTO,
		response: res(FunctionSourceLocation),
	},
);
