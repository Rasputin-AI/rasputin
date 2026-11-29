import { timingSafeEqual } from 'node:crypto';
import env from '~env';
import { hashSensitiveValue } from '~utils/crypto';

export const getCompletionToken = async (conversationId: string, machineId: string) => {
	const pepper = await env.core.OPENCODE_SERVER_HASH_PEPPER;
	if (!pepper) throw new Error('OPENCODE_SERVER_HASH_PEPPER is not set');
	return hashSensitiveValue(`rasputin:completion:${conversationId}:${machineId}`, pepper);
};

export const verifyCompletionToken = async (
	authorization: string | undefined,
	conversationId: string,
	machineId: string,
) => {
	if (!authorization?.startsWith('Bearer ')) return false;
	const encoder = new TextEncoder();
	const received = encoder.encode(authorization.slice(7));
	const expected = encoder.encode(await getCompletionToken(conversationId, machineId));
	return received.length === expected.length && timingSafeEqual(received, expected);
};
