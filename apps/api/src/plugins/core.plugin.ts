import { cors } from '@elysiajs/cors';
import { Elysia } from 'elysia';
import { rateLimit } from 'elysia-rate-limit';
import { shouldLogRequestQuery } from '@/lib/redact-logged-request-url';
import { mcpOriginRejection } from '@/routes/mcp/mcp-cors';
import { logger } from '~core/logger';
import { WEB_ORIGIN } from '~core/origin';
import env from '~env';
import { errorPlugin } from './error.plugin';
import { resPlugin } from './res.plugin';

const tooManyRequests = new Response(
	JSON.stringify({ status: 'error', message: 'Too many requests' }),
	{ status: 429, headers: { 'Content-Type': 'application/json' } },
);

const clientIp = (headers: Headers) =>
	headers.get('fly-client-ip') ?? headers.get('x-forwarded-for') ?? Math.random().toString();

const isIngestPath = (path: string) => path === '/ingest' || path.startsWith('/ingest/');

const isWebhookPath = (path: string) =>
	path.endsWith('/webhook') || path.endsWith('/interactions') || path.endsWith('/slack/events');

const isPublicOAuthMetadataPath = (path: string) =>
	path.startsWith('/.well-known/') || path.startsWith('/api/auth/.well-known/');

const isMcpPath = (path: string) => path === '/mcp';

export const corePlugin = new Elysia({ name: 'core.plugin' })
	.use(resPlugin)
	.use(
		rateLimit({
			duration: 1000,
			max: 4,
			errorResponse: tooManyRequests,
			generator: ({ url, headers }) => {
				const path = new URL(url).pathname;
				if (isWebhookPath(path) || isIngestPath(path) || isMcpPath(path)) {
					return Math.random().toString();
				}
				if (env.ENVIRONMENT === 'dev') return `${path}:locahost`;
				return `${path}${clientIp(headers)}`;
			},
		}),
	)
	.use(
		rateLimit({
			duration: 1000,
			max: 80,
			errorResponse: tooManyRequests,
			generator: ({ url, headers }) => {
				const path = new URL(url).pathname;
				if (!isIngestPath(path)) return Math.random().toString();
				if (env.ENVIRONMENT === 'dev') return 'ingest:localhost';
				// Per public IP, not Authorization: random tokens would mint unlimited buckets.
				return `ingest:${clientIp(headers)}`;
			},
		}),
	)
	.use(
		rateLimit({
			duration: 1000,
			max: 20,
			errorResponse: tooManyRequests,
			generator: ({ url, headers }) => {
				const path = new URL(url).pathname;
				if (!isMcpPath(path)) return Math.random().toString();
				if (env.ENVIRONMENT === 'dev') return 'mcp:localhost';
				// Per process only; Fly instances do not share this bucket.
				return `mcp:${clientIp(headers)}`;
			},
		}),
	)
	.use(
		cors({
			origin: (request) => {
				const origin = request.headers.get('origin');
				if (!origin) return true;
				if (env.ENVIRONMENT === 'dev') return true;
				if (origin === WEB_ORIGIN) return true;
				try {
					const path = new URL(request.url).pathname;
					// @elysiajs/cors answers OPTIONS before the MCP route, so /mcp uses the MCP allowlist here.
					if (isMcpPath(path)) return mcpOriginRejection(request) === undefined;
					if (
						path === '/ingest' ||
						path.startsWith('/ingest/') ||
						isPublicOAuthMetadataPath(path)
					) {
						return true;
					}
				} catch {
					return false;
				}
				return false;
			},
			credentials: true,
			allowedHeaders: [
				'Authorization',
				'Content-Type',
				'Request-Source-Url',
				'Access-Control-Allow-Credentials',
				'Set-Cookie',
				'MCP-Protocol-Version',
				'MCP-Session-Id',
				'Mcp-Method',
				'Mcp-Name',
				'Last-Event-ID',
			],
		}),
	)
	.onAfterHandle({ as: 'global' }, ({ request, set }) => {
		const path = new URL(request.url).pathname;
		if (!isPublicOAuthMetadataPath(path)) return;
		set.headers['access-control-allow-origin'] = '*';
		delete set.headers['access-control-allow-credentials'];
		delete set.headers['Access-Control-Allow-Credentials'];
	})
	.derive({ as: 'global' }, ({ path, headers }) => {
		const contextId = logger.createContext();
		logger.populateContext(contextId, {
			path,
			ip: headers['fly-client-ip'] ?? headers['x-forwarded-for'],
			requestPath: headers['request-source-url'],
		});
		return { contextId };
	})
	.derive({ as: 'global' }, () => ({ requestStartTime: Date.now() }))
	.onAfterHandle({ as: 'global' }, async ({ requestStartTime, path, contextId, params, query }) => {
		const requestTime = `${((Date.now() - requestStartTime) / 1000).toFixed(2)}s`;
		if (path !== '/status') {
			logger.debug('Endpoint handler hit', contextId, {
				requestTime,
				params,
				query: shouldLogRequestQuery(path) ? query : undefined,
			});
		}
	})
	.use(errorPlugin);
