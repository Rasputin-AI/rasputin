import type { DocsServerPlatform } from './docs-platform';

export const runtimeRecorderOverviewLead =
	'Record calls, arguments, and returns inside scoped executions. Rasputin saves that trace when the execution fails, or when you use Capture for the next matching executions.';

const packageName = {
	node: '@rasputin-ai/node',
	elysia: '@rasputin-ai/elysia',
	express: '@rasputin-ai/express',
	fastify: '@rasputin-ai/fastify',
	hono: '@rasputin-ai/hono',
} as const;

const clientName = {
	node: 'rasputin',
	elysia: 'client',
	express: 'client',
	fastify: 'client',
	hono: 'client',
} as const;

const rasputinInitBinding = {
	node: 'const rasputin = RasputinInit({',
	elysia: 'const { client, plugin } = RasputinInit({',
	express: 'const { client, requestMiddleware, errorMiddleware } = RasputinInit({',
	fastify: 'const { client, plugin } = RasputinInit({',
	hono: 'const { client, middleware } = RasputinInit({',
} as const;

export const deriveClientName = (integration: DocsServerPlatform) => clientName[integration];

export const deriveRasputinInitBinding = (integration: DocsServerPlatform) =>
	rasputinInitBinding[integration];

const compiledSupportRow = {
	environment: 'TypeScript compiled to multiple JavaScript files',
	support: 'Run rasputin-instrument on dist after tsc. Keep .js.map next to output.',
};

const unsupportedSupportRows = [
	{
		environment: 'Single-file bundles (esbuild, tsup, webpack, Vite SSR, Next.js)',
		support: 'Not supported. Use execution.trace().',
	},
	{
		environment: 'tsx, custom Node loader stacks, and Node native TypeScript execution',
		support: 'Automatic instrumentation is not supported.',
	},
	{
		environment:
			'Serverless and edge runtimes (Lambda, Vercel, Cloudflare Workers, Deno, and similar)',
		support: 'Not supported. Rasputin needs a long-running Node or Bun process.',
	},
];

export const recorderConfigOptions = [
	{ name: 'enabled', defaultValue: 'true', description: 'Turns runtime-state capture on or off.' },
	{
		name: 'maxEventsPerExecution',
		defaultValue: '1500',
		description: 'Maximum events kept for one execution.',
	},
	{
		name: 'maxCapturedCallsPerFunction',
		defaultValue: '1',
		description: 'Detailed successful calls kept before similar calls are summarized.',
	},
	{
		name: 'maxActiveMemoryBytes',
		defaultValue: '64 MiB',
		description: 'Maximum recorder memory shared across active executions.',
	},
	{
		name: 'maxDepth',
		defaultValue: '3',
		description: 'Maximum captured value depth.',
	},
	{
		name: 'maxObjectKeys',
		defaultValue: '30',
		description: 'Maximum properties kept from one object.',
	},
	{
		name: 'maxArrayElements',
		defaultValue: '20',
		description: 'Maximum items kept from one array, map, or set.',
	},
	{
		name: 'maxStringLength',
		defaultValue: '500',
		description: 'Maximum characters kept from one string.',
	},
	{
		name: 'maxSerializedValueBytes',
		defaultValue: '16 KiB',
		description: 'Maximum retained size of one captured value.',
	},
	{
		name: 'redactKeys',
		defaultValue: '[]',
		description:
			'Extra property names copied at init and applied at ingest with the default sensitive names.',
	},
	{
		name: 'excludeSources',
		defaultValue: '[]',
		description: 'Source globs or function-name patterns to exclude.',
	},
	{
		name: 'alwaysCaptureValues',
		defaultValue: 'false',
		description:
			'Capture arguments and returns on every execution. Default false records calls and timings without values until a qualifying error, then captures values for matching executions for a fixed window.',
	},
	{
		name: 'dynamicFullCaptureDurationMs',
		defaultValue: '3600000',
		description:
			'How long matching executions keep capturing values after the first qualifying error. Default 1 hour. Clamped to 1 second–7 days. Ignored when alwaysCaptureValues is true.',
	},
	{
		name: 'dynamicDurationSampling',
		defaultValue: 'false',
		description:
			'Default false: every eligible function call is timed. True measures durations on a progressive schedule shared by function metrics and lightweight execution recording, per function, direct caller, and execution type, then resets those counters every hour. Call and failure counts are never sampled. Selected sessions, activations, and full capture still record every duration; metric duration statistics follow the same schedule.',
	},
];

export const recorderSupportNote = {
	node: 'Tested on Bun 1.3.13 and Node 24.19.0 (22.15+ minimum) as a long-running process. Without auto-instrumentation, use execution.createScope() and execution.trace().',
	elysia:
		'Tested on Bun 1.3.13, Node 24.19.0, and Elysia 1.4.28 (22.15+ minimum) as a long-running process. Without auto-instrumentation, use execution.createScope() and execution.trace().',
	express:
		'Tested on Bun 1.3.13, Node 24.19.0, and Express 5.1.0 (22.15+ minimum) as a long-running process. Without auto-instrumentation, use execution.createScope() and execution.trace().',
	fastify:
		'Tested on Bun 1.3.13, Node 24.19.0, and Fastify 5.12.8 (22.15+ minimum) as a long-running process. Without auto-instrumentation, use execution.createScope() and execution.trace().',
	hono: 'Tested on Bun 1.3.13, Node 24.19.0, and Hono 4.13.22 (22.15+ minimum) as a long-running process. Without auto-instrumentation, use execution.createScope() and execution.trace().',
} as const;

export const recorderBuildInstrumentationScripts = `{
  "scripts": {
    "build": "tsc && rasputin-instrument dist",
    "start:node": "node dist/app.js",
    "start:bun": "bun dist/app.js"
  }
}`;

export const deriveRecorderDirectTsScripts = (integration: DocsServerPlatform) => {
	const pkg = packageName[integration];
	return `{
  "scripts": {
    "start:bun": "bun --preload ${pkg}/instrument/bun src/app.ts",
    "start:node": "node --import ${pkg}/instrument/node dist/app.js"
  }
}`;
};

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
  dynamicDurationSampling: false,
});`;
};

export const deriveRuntimeSupportRows = (integration: DocsServerPlatform) => {
	const pkg = packageName[integration];
	const framework =
		integration === 'elysia'
			? 'Elysia 1.4+'
			: integration === 'express'
				? 'Express 5'
				: integration === 'fastify'
					? 'Fastify 5.12.8+'
					: integration === 'hono'
						? 'Hono 4.8+'
						: undefined;
	const runtimeRows = framework
		? [
				{
					environment: `${framework} on Bun 1.3.x, running .ts or .js files directly`,
					support: `Use --preload ${pkg}/instrument/bun.`,
				},
				{
					environment: `${framework} on Node.js 22.15 or newer, unbundled ESM/CJS`,
					support: `Use rasputin-instrument, or --import ${pkg}/instrument/node. Node 22 and 24 are the supported LTS lines.`,
				},
			]
		: [
				{
					environment: 'Bun 1.3.x running .ts or .js files directly',
					support: `Use --preload ${pkg}/instrument/bun.`,
				},
				{
					environment: 'Node.js 22.15 or newer, unbundled ESM/CJS',
					support: `Use rasputin-instrument, or --import ${pkg}/instrument/node. Node 22 and 24 are the supported LTS lines.`,
				},
			];

	return [compiledSupportRow, ...runtimeRows, ...unsupportedSupportRows];
};
