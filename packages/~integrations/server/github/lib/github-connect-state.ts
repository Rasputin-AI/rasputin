import { createHmac } from 'node:crypto';
import { encodeJsonBase64Url } from '~utils/binary';
import { isRecord } from '~utils/is-record';
import { getGithubStateSecret } from './init-github';

const STATE_TTL_MS = 10 * 60 * 1000;

type GithubConnectState = {
	organizationId: string;
	userId: string;
	returnTo: string;
	exp: number;
};

export const createGithubConnectState = (input: {
	organizationId: string;
	userId: string;
	returnTo: string;
}): string => {
	const payload: GithubConnectState = {
		...input,
		exp: Date.now() + STATE_TTL_MS,
	};

	const data = encodeJsonBase64Url(payload);
	const signature = createHmac('sha256', getGithubStateSecret()).update(data).digest('base64url');

	return `${data}.${signature}`;
};

export const parseGithubConnectState = (token: string): GithubConnectState | null => {
	const separatorIndex = token.indexOf('.');
	if (separatorIndex === -1) return null;

	const data = token.slice(0, separatorIndex);
	const signature = token.slice(separatorIndex + 1);
	const expectedSignature = createHmac('sha256', getGithubStateSecret())
		.update(data)
		.digest('base64url');

	if (signature !== expectedSignature) return null;

	try {
		const payload: unknown = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));

		if (!isRecord(payload)) return null;
		const { organizationId, userId, returnTo, exp } = payload;

		if (
			typeof organizationId !== 'string' ||
			typeof userId !== 'string' ||
			typeof returnTo !== 'string' ||
			typeof exp !== 'number' ||
			exp < Date.now()
		) {
			return null;
		}

		return { organizationId, userId, returnTo, exp };
	} catch {
		return null;
	}
};
