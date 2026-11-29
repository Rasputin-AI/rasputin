import { createHmac } from 'node:crypto';
import { getSlackOAuthStateSecret } from './init-slack-oauth-client';
import type { SlackConnectState } from './slack-oauth-types';

export const parseSlackConnectState = (token: string): SlackConnectState | null => {
	const separatorIndex = token.indexOf('.');
	if (separatorIndex === -1) return null;

	const data = token.slice(0, separatorIndex);
	const signature = token.slice(separatorIndex + 1);

	const expectedSignature = createHmac('sha256', getSlackOAuthStateSecret())
		.update(data)
		.digest('base64url');

	if (signature !== expectedSignature) return null;

	try {
		const payload = JSON.parse(
			Buffer.from(data, 'base64url').toString('utf8'),
		) as SlackConnectState;
		if (payload.exp < Date.now()) return null;
		return payload;
	} catch {
		return null;
	}
};
