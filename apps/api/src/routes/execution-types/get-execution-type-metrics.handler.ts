import { ExecutionTypeMetrics, FunctionListRange } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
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

const { guard, plugin } = projectPlugin;
export const getExecutionTypeMetricsHandler = new Elysia().use(plugin).get(
	'/:projectId/:executionTypeId/metrics',
	async ({ organizationId, projectId, res, params, query }) => {
		const metrics = await getExecutionTypeMetrics({
			organizationId,
			projectId,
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
