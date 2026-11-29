import { createHmac } from 'node:crypto';
import type { ComposioConnectState } from './composio-types';
import { getComposioApiKey } from './init-composio-client';

const parseConnectStatePayload = (payload: unknown): ComposioConnectState | null => {
	if (typeof payload !== 'object' || payload === null) return null;

	if (
		!('organizationId' in payload) ||
		!('userId' in payload) ||
		!('toolkitSlug' in payload) ||
		!('displayName' in payload) ||
		!('returnTo' in payload) ||
		!('exp' in payload)
	) {
		return null;
	}

	const { organizationId, userId, toolkitSlug, displayName, returnTo, exp } = payload;
	if (
		typeof organizationId !== 'string' ||
		typeof userId !== 'string' ||
		typeof toolkitSlug !== 'string' ||
		typeof displayName !== 'string' ||
		typeof returnTo !== 'string' ||
		typeof exp !== 'number' ||
		!displayName.trim() ||
		exp < Date.now()
	) {
		return null;
	}

	return { organizationId, userId, toolkitSlug, displayName: displayName.trim(), returnTo, exp };
};

export const parseConnectState = (token: string): ComposioConnectState | null => {
	const separatorIndex = token.indexOf('.');
	if (separatorIndex === -1) return null;

	const data = token.slice(0, separatorIndex);

	const expectedSignature = createHmac('sha256', getComposioApiKey())
		.update(data)
		.digest('base64url');

	if (token.slice(separatorIndex + 1) !== expectedSignature) return null;

	try {
		const payload: unknown = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
		return parseConnectStatePayload(payload);
	} catch {
		return null;
	}
};
