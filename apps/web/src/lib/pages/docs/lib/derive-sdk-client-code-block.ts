import type { DocsServerPlatform } from './docs-platform';

export const deriveSdkClientCodeBlock = (sdk: DocsServerPlatform) => {
	if (sdk === 'node') {
		return `import { RasputinInit } from '@rasputin-ai/node';

const rasputin = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});`;
	}

	if (sdk === 'express') {
		return `import express from 'express';
import { RasputinInit } from '@rasputin-ai/express';

const { client, requestMiddleware, errorMiddleware } = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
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
	}

	if (sdk === 'hono') {
		return `import { Hono } from 'hono';
import { RasputinInit } from '@rasputin-ai/hono';

const { client, middleware } = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const app = new Hono();

app.use(middleware); // Register before other middleware and routes.
app.get('/health', (c) => c.text('ok'));`;
	}

	if (sdk === 'koa') {
		return `import Koa from 'koa';
import { RasputinInit } from '@rasputin-ai/koa';

const { client, middleware } = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const app = new Koa();

app.use(middleware); // Register first, before error handlers and routes.
app.use(async (ctx) => {
  ctx.body = 'ok';
});`;
	}

	if (sdk === 'fastify') {
		return `import Fastify from 'fastify';
import { RasputinInit } from '@rasputin-ai/fastify';

const { client, plugin } = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const app = Fastify();

await app.register(plugin); // Register before routes and route plugins.
app.get('/health', async () => 'ok');`;
	}

	return `import { Elysia } from 'elysia';
import { RasputinInit } from '@rasputin-ai/elysia';

const { client, plugin } = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const app = new Elysia().use(plugin);
// If you use multiple plugins, register Rasputin as early as possible in the chain.`;
};
