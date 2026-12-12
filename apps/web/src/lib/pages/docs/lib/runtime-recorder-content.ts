import type { DocsServerPlatform } from './docs-platform';

export const runtimeRecorderOverviewLead =
	'Record calls, arguments, and returns inside scoped executions. Rasputin saves that trace when the execution fails, or when you use Capture for the next matching executions.';

const clientName = {
	node: 'rasputin',
	elysia: 'client',
	express: 'client',
	fastify: 'client',
	hono: 'client',
	koa: 'client',
} as const;

const rasputinInitBinding = {
	node: 'const rasputin = RasputinInit({',
	elysia: 'const { client, plugin } = RasputinInit({',
	express: 'const { client, requestMiddleware, errorMiddleware } = RasputinInit({',
	fastify: 'const { client, plugin } = RasputinInit({',
	hono: 'const { client, middleware } = RasputinInit({',
	koa: 'const { client, middleware } = RasputinInit({',
} as const;

export const deriveClientName = (integration: DocsServerPlatform) => clientName[integration];

export const deriveRasputinInitBinding = (integration: DocsServerPlatform) =>
	rasputinInitBinding[integration];

export const recorderConfigOptions = [
	{ name: 'enabled', defaultValue: 'true', description: 'Turns recording on or off.' },
	{
		name: 'maxEventsPerExecution',
		defaultValue: '1500',
		description: 'Most events kept for one execution.',
	},
	{
		name: 'maxCapturedCallsPerFunction',
		defaultValue: '1',
		description: 'Detailed successful calls kept per function. Later ones are summarized.',
	},
	{
		name: 'maxActiveMemoryBytes',
		defaultValue: '64 MiB',
		description: 'Most memory the recorder uses across running executions.',
	},
	{
		name: 'maxDepth',
		defaultValue: '3',
		description: 'How deep nested values are captured.',
	},
	{
		name: 'maxObjectKeys',
		defaultValue: '30',
		description: 'Most properties kept from one object.',
	},
	{
		name: 'maxArrayElements',
		defaultValue: '20',
		description: 'Most items kept from one array, map, or set.',
	},
	{
		name: 'maxStringLength',
		defaultValue: '500',
		description: 'Most characters kept from one string.',
	},
	{
		name: 'maxSerializedValueBytes',
		defaultValue: '16 KiB',
		description: 'Largest size kept for one value.',
	},
	{
		name: 'redactKeys',
		defaultValue: '[]',
		description: 'Extra property names to hide, on top of the default ones.',
	},
	{
		name: 'excludeSources',
		defaultValue: '[]',
		description: 'File globs or function name patterns to leave out.',
	},
	{
		name: 'alwaysCaptureValues',
		defaultValue: 'false',
		description: 'Capture arguments and return values on every execution. See adaptive mode.',
	},
	{
		name: 'dynamicFullCaptureDurationMs',
		defaultValue: '3600000',
		description:
			'How long values keep being captured after an error. 1 hour by default, between 1 second and 7 days.',
	},
	{
		name: 'dynamicDurationSampling',
		defaultValue: 'true',
		description:
			'Times only a sample of calls to keep overhead low. Every call and failure is still counted. Set false to time every call. It goes next to executionRecorder, not inside it.',
	},
];

export const executionKindRows = [
	{
		kind: 'http',
		description: 'One HTTP request (set method, route, and status when you scope it yourself).',
	},
	{
		kind: 'job',
		description: 'One background or queue worker iteration.',
	},
	{
		kind: 'scheduled',
		description: 'One cron or scheduled run. Use a stable name.',
	},
	{
		kind: 'custom',
		description: 'Other work that does not fit the kinds above.',
	},
] as const;

export const deriveCreateScopeExample = (integration: DocsServerPlatform) => {
	const client = clientName[integration];
	return `const scope = ${client}.execution.createScope({
  kind: 'job',
  name: 'sync-invoices',
});

scope.captureInput(job);

try {
  return await scope.run(() => syncInvoices(job));
} catch (error) {
  const observation = scope.observeError(error);
  ${client}.captureException(error, { observation });
} finally {
  scope.finish();
}`;
};

export const elysiaPluginChainExample = `import { Elysia } from 'elysia';
import { RasputinInit } from '@rasputin-ai/elysia';

const { client, plugin } = RasputinInit({
  // ...required options
});

const app = new Elysia()
  .use(plugin)
  .use(otherPlugin)
  .get('/health', () => 'ok');`;

export const expressMiddlewareChainExample = `import express from 'express';
import { RasputinInit } from '@rasputin-ai/express';

const { client, requestMiddleware, errorMiddleware } = RasputinInit({
  // ...required options
});

const app = express();

app.use(requestMiddleware); // Register before parsers and routes.
app.use(express.json());
app.get('/health', (_req, res) => {
  res.send('ok');
});
app.use(errorMiddleware); // Register before your final error handler.
app.use((_error, _req, res, _next) => {
  res.status(500).json({ error: 'internal' });
});`;

export const honoMiddlewareChainExample = `import { Hono } from 'hono';
import { RasputinInit } from '@rasputin-ai/hono';

const { client, middleware } = RasputinInit({
  // ...required options
});

const app = new Hono();

app.use(middleware); // Register before other middleware and routes.
app.get('/health', (c) => c.text('ok'));`;

export const koaMiddlewareChainExample = `import Koa from 'koa';
import { bodyParser } from '@koa/bodyparser';
import Router from '@koa/router';
import { RasputinInit } from '@rasputin-ai/koa';

const { client, middleware } = RasputinInit({
  // ...required options
});

const app = new Koa();
const router = new Router();

router.get('/health', (ctx) => {
  ctx.body = 'ok';
});

app.use(middleware); // Register first, before error handlers, parsers and routes.
app.use(bodyParser());
app.use(router.routes());`;

export const fastifyPluginChainExample = `import Fastify from 'fastify';
import { RasputinInit } from '@rasputin-ai/fastify';

const { client, plugin } = RasputinInit({
  // ...required options
});

const app = Fastify();

await app.register(plugin); // Register before routes and route plugins.
app.get('/health', async () => 'ok');`;

export const deriveHttpScopeExample = (integration: DocsServerPlatform) => {
	const client = clientName[integration];
	return `const scope = ${client}.execution.createScope({
  kind: 'http',
  request: { method: req.method, route: req.url },
});

try {
  await scope.run(async () => {
    await handleRequest(req, res);
  });
} catch (error) {
  const observation = scope.observeError(error);
  ${client}.captureException(error, { observation });
} finally {
  scope.finish({ request: { status: res.statusCode } });
}`;
};

export const deriveScheduledScopeExample = (integration: DocsServerPlatform) => {
	const client = clientName[integration];
	return `const scope = ${client}.execution.createScope({
  kind: 'scheduled',
  name: 'nightly-rollup',
});

try {
  await scope.run(() => runNightlyRollup());
} catch (error) {
  const observation = scope.observeError(error);
  ${client}.captureException(error, { observation });
} finally {
  scope.finish();
}`;
};

export const deriveCaptureWithObservationExample = (integration: DocsServerPlatform) => {
	const client = clientName[integration];
	return `try {
  await chargeCustomer();
} catch (error) {
  const observation = scope.observeError(error);
  ${client}.captureException(error, { observation });
}`;
};

export const deriveExecutionTraceExample = (integration: DocsServerPlatform) => {
	const client = clientName[integration];
	return `// Identity: source path and function name (add @line:col when names collide)
const chargeCustomer = ${client}.execution.trace(
  'src/billing/charge.ts:chargeCustomer',
  async (customerId: string) => {
    // ...
  },
);`;
};

export const deriveAdaptiveModeConfigExample = (integration: DocsServerPlatform) => {
	const init = deriveRasputinInitBinding(integration);

	return `${init}
  // ...required options
  executionRecorder: {
    alwaysCaptureValues: true,
  },
});`;
};

export const deriveRecorderConfigExample = (integration: DocsServerPlatform) => {
	const init = deriveRasputinInitBinding(integration);

	return `${init}
  // ...required options
  executionRecorder: {
    dynamicFullCaptureDurationMs: 3_600_000,
    excludeSources: ['src/logger/**', 'packages/shared-logger/**'],
    redactKeys: ['customerEmail'],
    maxEventsPerExecution: 200,
  },
  dynamicDurationSampling: false, // Time every call, not just a sample
});`;
};
