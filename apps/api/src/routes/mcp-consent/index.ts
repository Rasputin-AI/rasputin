import { Elysia } from 'elysia';
import { loadMcpConsentContextHandler } from './load-mcp-consent-context.handler';

export const mcpConsentRoute = new Elysia().group('/mcpConsent', (group) =>
	group.use(loadMcpConsentContextHandler),
);
