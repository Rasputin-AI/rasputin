import { Elysia, t } from 'elysia';
import { projectDsnPlugin, res } from '@/plugins';
import { db } from '~db';
import { FunctionMetrics, OrganizationUsage } from '~db/services';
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
export const postFunctionMetricsHandler = new Elysia()
	.onParse(async ({ request }) => parseFunctionMetricsBody(request))
	.use(plugin)
	.post(
		'/functionMetrics',
		async ({ projectId, organizationId, res, body }) => {
			if (!isParsedFunctionMetricsBody(body)) {
				return res.badRequest('invalid function metrics batch');
			}
			if (!body.ok) return res.badRequest(body.message);

			if (!(await OrganizationUsage.canPersistMetrics(organizationId))) {
				return res.ok({ ok: true, duplicate: false, persisted: false });
			}

			const result = await FunctionMetrics.ingestBatch(db, {
				projectId,
				organizationId,
				decodedBytes: body.decodedBytes,
				observedAt: new Date(),
			});

			if (result.ok) {
				return res.ok({ ok: true, duplicate: result.duplicate, persisted: true });
			}
			if (result.status === 'invalid') {
				return res.badRequest('invalid function metrics batch');
			}

			return res.conflict(result.code);
		},
		{ ...guard, response: res(resDTO) },
	);
