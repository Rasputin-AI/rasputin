import { Environment, FunctionDetail, FunctionListRange } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { db } from '~db';
import { FunctionMetrics } from '~db/services';

const reqQueryDTO = t.Object({
	environment: Environment,
	range: FunctionListRange,
	executionTypeId: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
	release: t.Optional(t.String({ pattern: '^[0-9a-f]{7,40}$' })),
	to: t.Optional(t.String({ format: 'date-time' })),
	from: t.Optional(t.String({ format: 'date-time' })),
});

const reqParamsDTO = t.Object({
	projectId: t.String(),
	logicalKey: t.String({ pattern: '^[0-9a-f]{64}$' }),
});

const { guard, plugin } = userPlugin;
export const getFunctionDetailHandler = new Elysia().use(plugin).get(
	'/:projectId/:logicalKey',
	async ({ session, res, params, query }) => {
		if (!session.activeOrganizationId) return res.badRequest('No organization selected');
		const organizationId = session.activeOrganizationId;

		const now = new Date(Math.floor(Date.now() / 60_000) * 60_000);
		const window = resolveFunctionTimeWindow(query, now);

		if (!window) {
			return res.badRequest('Invalid time window');
		}

		const detail = await FunctionMetrics.getDetail(db, {
			...params,
			...query,
			organizationId,
			...window,
		});

		if (!detail) return res.notFound('Function not found');

		return res.ok(detail);
	},
	{
		...guard,
		params: reqParamsDTO,
		query: reqQueryDTO,
		response: res(FunctionDetail),
	},
);
