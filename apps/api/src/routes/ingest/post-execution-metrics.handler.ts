import { Elysia, t } from 'elysia';
import { projectDsnPlugin, res } from '@/plugins';
import { ExecutionMetrics, OrganizationUsage } from '~db/services';
import {
	isParsedFunctionMetricsBody,
	parseFunctionMetricsBody,
} from './lib/function-metrics/parse-function-metrics-body';

const resDTO = t.Object({
	ok: t.Literal(true),
	duplicate: t.Boolean(),
	persisted: t.Boolean(),
});

const { guard, plugin } = projectDsnPlugin;
export const postExecutionMetricsHandler = new Elysia()
	.onParse(async ({ request }) => parseFunctionMetricsBody(request))
	.use(plugin)
	.post(
		'/executionMetrics',
		async ({ projectId, organizationId, res, body }) => {
			if (!isParsedFunctionMetricsBody(body)) {
				return res.badRequest('invalid execution metrics batch');
			}
			if (!body.ok) return res.badRequest('invalid execution metrics batch');

			if (!(await OrganizationUsage.canPersistMetrics(organizationId))) {
				return res.ok({ ok: true, duplicate: false, persisted: false });
			}

			const result = await ExecutionMetrics.ingestBatch({
				projectId,
				organizationId,
				decodedBytes: body.decodedBytes,
				observedAt: new Date(),
			});

			if (result.ok) {
				return res.ok({ ok: true, duplicate: result.duplicate, persisted: true });
			}

			if (result.status === 'invalid') {
				return res.badRequest('invalid execution metrics batch');
			}

			return res.conflict(result.code);
		},
		{ ...guard, response: res(resDTO) },
	);
