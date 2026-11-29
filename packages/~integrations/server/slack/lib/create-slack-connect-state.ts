import { createHmac } from 'node:crypto';
import { encodeJsonBase64Url } from '~utils/binary';
import { getSlackOAuthStateSecret } from './init-slack-oauth-client';

const STATE_TTL_MS = 10 * 60 * 1000;

export const createSlackConnectState = (input: {
	organizationId: string;
	userId: string;
	returnTo: string;
}): string => {
	const payload = {
		...input,
		exp: Date.now() + STATE_TTL_MS,
	};

	const data = encodeJsonBase64Url(payload);
	const signature = createHmac('sha256', getSlackOAuthStateSecret())
		.update(data)
		.digest('base64url');

	return `${data}.${signature}`;
};
