import { createHmac } from 'node:crypto';
import { encodeJsonBase64Url } from '~utils/binary';
import { getComposioApiKey } from './init-composio-client';

const STATE_TTL_MS = 10 * 60 * 1000;

export const createConnectState = (input: {
	organizationId: string;
	userId: string;
	toolkitSlug: string;
	displayName: string;
	returnTo: string;
}): string => {
	const data = encodeJsonBase64Url({
		...input,
		displayName: input.displayName.trim(),
		exp: Date.now() + STATE_TTL_MS,
	});

	const signature = createHmac('sha256', getComposioApiKey()).update(data).digest('base64url');
	return `${data}.${signature}`;
};
