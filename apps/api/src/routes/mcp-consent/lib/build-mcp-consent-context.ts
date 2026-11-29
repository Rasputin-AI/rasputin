import { MCP_READ_SCOPE, MCP_WRITE_SCOPE } from '~core/constants';
import type { McpConsentContext } from '~core/data-types';
import type { PublicOAuthClient } from './public-oauth-client';

const httpsUri = (value: string | undefined): string | null => {
	if (!value) return null;
	try {
		return new URL(value).protocol === 'https:' ? value : null;
	} catch {
		return null;
	}
};

const redirectHostFromUri = (redirectUri: string): string | null => {
	try {
		const url = new URL(redirectUri);

		if (url.host) return url.host;
		if (url.hostname) return url.hostname;

		const protocol = url.protocol.replace(/:$/, '');
		return protocol.length > 0 ? protocol : null;
	} catch {
		return null;
	}
};

const displayName = (value: string | undefined): string | null => {
	const name = value?.trim();
	return name ? name : null;
};

export const buildMcpConsentContext = (input: {
	account: { email: string; name: string };
	client: PublicOAuthClient;
	redirectUri: string;
	scopes: string[];
}): McpConsentContext => {
	const redirectHost = redirectHostFromUri(input.redirectUri);
	if (!redirectHost) return { type: 'invalid' };

	const scopeSet = new Set(input.scopes);

	return {
		type: 'ready',
		account: input.account,
		client: {
			name: displayName(input.client.client_name),
			redirectHost,
			logoUri: httpsUri(input.client.logo_uri),
		},
		canRead: scopeSet.has(MCP_READ_SCOPE),
		canWrite: scopeSet.has(MCP_WRITE_SCOPE),
		continuedAccess: scopeSet.has('offline_access'),
	};
};
