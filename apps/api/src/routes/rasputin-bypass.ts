// @rasputin-ignore-file
import { Elysia } from 'elysia';
import { postExecutionMetricsHandler } from './ingest/post-execution-metrics.handler';
import { postFunctionMetricsHandler } from './ingest/post-function-metrics.handler';

const statusOk = { status: 'ok' };

const metricsIngest = new Elysia().group('/ingest', (group) =>
	group.use(postFunctionMetricsHandler).use(postExecutionMetricsHandler),
);

export const rasputinBypass = new Elysia({ name: 'rasputin-bypass' })
	// Ignore-file does not skip Rasputin's request wrap. This wrap must stay after RasputinInit.
	.wrap((handler) => (request: Request) => {
		const path = new URL(request.url).pathname;
		if (request.method === 'GET' && path === '/status') {
			return Response.json(statusOk);
		}

		if (
			request.method === 'POST' &&
			(path === '/ingest/functionMetrics' || path === '/ingest/executionMetrics')
		) {
			return metricsIngest.handle(request);
		}

		return handler(request);
	})
	.get('/status', () => statusOk);
