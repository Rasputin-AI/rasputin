import { createHmac } from 'node:crypto';
import type { DiscordConnectState } from './discord-types';
import { getDiscordStateSecret } from './init-discord-client';

export const parseDiscordConnectState = (token: string): DiscordConnectState | null => {
	const separatorIndex = token.indexOf('.');
	if (separatorIndex === -1) return null;

	const data = token.slice(0, separatorIndex);
	const signature = token.slice(separatorIndex + 1);

	const expectedSignature = createHmac('sha256', getDiscordStateSecret())
		.update(data)
		.digest('base64url');

	if (signature !== expectedSignature) return null;

	try {
		const payload = JSON.parse(
			Buffer.from(data, 'base64url').toString('utf8'),
		) as DiscordConnectState;

		if (payload.exp < Date.now()) return null;
		return payload;
	} catch {
		return null;
	}
};
