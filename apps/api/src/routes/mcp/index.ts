import { requireMcpAuth } from '@better-auth/mcp';
import {
	createMcpHandler,
	getOAuthProtectedResourceMetadataUrl,
} from '@modelcontextprotocol/server';
import { Elysia } from 'elysia';
import { auth } from '@/auth';
import { createRasputinMcpServer } from '@/lib/mcp/create-rasputin-mcp-server';
import {
	bearerAccessToken,
	mcpAuthInfoFromClaims,
	mcpContextFromAuthInfo,
} from '@/lib/mcp/mcp-auth';
import { MCP_SCOPES } from '~core/constants';
import { logger } from '~core/logger';
import { MCP_RESOURCE } from '~core/origin';
import { mcpOriginRejection, mcpPreflightResponse, withMcpCors } from './mcp-cors';

const mcpHttpHandler = createMcpHandler(
	(ctx) => {
		const context = ctx.authInfo ? mcpContextFromAuthInfo(ctx.authInfo) : null;
		if (!context) {
			throw new Error('MCP request is missing user-delegated auth');
		}

		return createRasputinMcpServer(context);
	},
	{
		onerror: (error) => {
			logger.error('MCP transport error', undefined, { message: error.message });
		},
	},
);

const handleAuthenticatedMcp: Parameters<typeof requireMcpAuth>[1] = async (request, claims) => {
	const authInfo = mcpAuthInfoFromClaims({
		token: bearerAccessToken(request),
		claims,
		contextId: logger.createContext(),
	});

	if (!authInfo) {
		return new Response(
			JSON.stringify({
				jsonrpc: '2.0',
				error: { code: -32001, message: 'User-delegated access token required' },
				id: null,
			}),
			{
				status: 401,
				headers: {
					'Content-Type': 'application/json',
					'WWW-Authenticate': `Bearer error="invalid_token", resource_metadata="${getOAuthProtectedResourceMetadataUrl(new URL(MCP_RESOURCE))}"`,
				},
			},
		);
	}

	return mcpHttpHandler.fetch(request, { authInfo });
};

// requireMcpAuth's Auth generic is not satisfied under TypeScript 7 (same plugin typing gap as mcp()).
const mcpGate = requireMcpAuth(
	auth as Parameters<typeof requireMcpAuth>[0],
	handleAuthenticatedMcp,
	{
		resource: MCP_RESOURCE,
		challengeScopes: MCP_SCOPES,
	},
);

export const mcpRoute = new Elysia({ name: 'mcp' }).all(
	'/mcp',
	async ({ request }) => {
		if (request.method === 'OPTIONS') return mcpPreflightResponse(request);

		const originRejected = mcpOriginRejection(request);
		if (originRejected) return originRejected;

		return withMcpCors(request, await mcpGate(request));
	},
	{ parse: 'none' },
);
