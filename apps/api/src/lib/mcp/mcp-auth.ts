import type { AuthInfo } from '@modelcontextprotocol/server';
import { MCP_RESOURCE } from '~core/origin';

export type McpContext = {
	userId: string;
	clientId: string;
	scopes: string[];
	contextId: string;
};

type AccessTokenClaims = {
	sub?: unknown;
	client_id?: unknown;
	scope?: unknown;
	exp?: unknown;
};

const asNonEmptyString = (value: unknown) => {
	return typeof value === 'string' && value.length > 0 ? value : null;
};

const scopesFromClaim = (value: unknown) => {
	if (typeof value === 'string') return value.split(' ').filter(Boolean);
	if (!Array.isArray(value)) return [];
	return value.filter((scope) => typeof scope === 'string');
};

export const mcpAuthInfoFromClaims = (input: {
	token: string;
	claims: AccessTokenClaims;
	contextId: string;
}): AuthInfo | null => {
	const userId = asNonEmptyString(input.claims.sub);
	const clientId = asNonEmptyString(input.claims.client_id);
	if (!userId || !clientId) return null;

	return {
		token: input.token,
		clientId,
		scopes: scopesFromClaim(input.claims.scope),
		expiresAt: typeof input.claims.exp === 'number' ? input.claims.exp : undefined,
		resource: new URL(MCP_RESOURCE),
		extra: { userId, contextId: input.contextId },
	};
};

export const mcpContextFromAuthInfo = (authInfo: AuthInfo): McpContext | null => {
	const userId = authInfo.extra?.userId;
	const contextId = authInfo.extra?.contextId;

	if (typeof userId !== 'string' || typeof contextId !== 'string') return null;

	return {
		userId,
		clientId: authInfo.clientId,
		scopes: authInfo.scopes,
		contextId,
	};
};

export const bearerAccessToken = (request: Request) => {
	const authorization = request.headers.get('authorization');
	if (!authorization) return '';

	const [scheme, token] = authorization.split(' ');
	if (!scheme || !token || scheme.toLowerCase() !== 'bearer') return '';

	return token;
};
