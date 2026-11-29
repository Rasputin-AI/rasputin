import { createHmac } from 'node:crypto';
import { encodeJsonBase64Url } from '~utils/binary';
import { getDiscordStateSecret } from './init-discord-client';

const STATE_TTL_MS = 10 * 60 * 1000;

export const createDiscordConnectState = (input: {
	organizationId: string;
	userId: string;
	returnTo: string;
}): string => {
	const payload = {
		...input,
		exp: Date.now() + STATE_TTL_MS,
	};

	const data = encodeJsonBase64Url(payload);
	const signature = createHmac('sha256', getDiscordStateSecret()).update(data).digest('base64url');

	return `${data}.${signature}`;
};
