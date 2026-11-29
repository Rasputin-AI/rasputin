import { ExecutionTypeMetrics, FunctionListRange } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { getExecutionTypeMetrics } from './lib/get-execution-type-metrics';

const reqQueryDTO = t.Object({
	range: FunctionListRange,
	from: t.Optional(t.String({ format: 'date-time' })),
	to: t.Optional(t.String({ format: 'date-time' })),
});

const reqParamsDTO = t.Object({
	projectId: t.String(),
	executionTypeId: t.String(),
});

const { guard, plugin } = userPlugin;
export const getExecutionTypeMetricsHandler = new Elysia().use(plugin).get(
	'/:projectId/:executionTypeId/metrics',
	async ({ session, res, params, query }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const metrics = await getExecutionTypeMetrics({
			organizationId: session.activeOrganizationId,
			projectId: params.projectId,
			executionTypeId: params.executionTypeId,
			range: query.range,
			from: query.from,
			to: query.to,
		});

		if (metrics === 'not_found') return res.notFound('Execution type not found');
		if (metrics === 'invalid_window') return res.badRequest('Invalid time window');

		return res.ok(metrics);
	},
	{
		...guard,
		params: reqParamsDTO,
		query: reqQueryDTO,
		response: res(ExecutionTypeMetrics),
	},
);
