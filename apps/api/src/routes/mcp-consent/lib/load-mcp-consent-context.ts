import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import { auth } from '@/auth';
import type { McpConsentContext } from '~core/data-types';
import { buildMcpConsentContext } from './build-mcp-consent-context';
import { loadPublicOAuthClient } from './load-public-oauth-client';
import { signedOAuthQueryFromSearch } from './signed-oauth-query';

const invalid: McpConsentContext = { type: 'invalid' };

export const loadMcpConsentContext = async (input: {
	oauthQuery: string;
	headers: Headers;
	account: { email: string; name: string };
}): Promise<McpConsentContext> => {
	const signedQuery = signedOAuthQueryFromSearch(input.oauthQuery);
	if (!signedQuery) return invalid;

	const { secret } = await auth.$context;
	if (!(await verifyOAuthQueryParams(signedQuery, secret))) return invalid;

	const params = new URLSearchParams(signedQuery);
	const clientId = params.get('client_id');
	const redirectUri = params.get('redirect_uri');
	if (!clientId || !redirectUri) return invalid;

	const client = await loadPublicOAuthClient(clientId, input.headers);
	if (!client) return invalid;

	return buildMcpConsentContext({
		account: input.account,
		client,
		redirectUri,
		scopes: params.get('scope')?.split(' ').filter(Boolean) ?? [],
	});
};
