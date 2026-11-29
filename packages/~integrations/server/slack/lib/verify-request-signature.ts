import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSlackOAuthSigningSecret } from './init-slack-oauth-client';

export const verifyRequestSignature = (
	rawBody: string,
	signatureHeader: string | null,
	timestampHeader: string | null,
): boolean => {
	if (!signatureHeader || !timestampHeader) return false;

	const timestamp = Number(timestampHeader);
	if (!Number.isFinite(timestamp)) return false;
	if (Math.abs(Date.now() / 1000 - timestamp) > 60 * 5) return false;

	const digest = `v0=${createHmac('sha256', getSlackOAuthSigningSecret())
		.update(`v0:${timestampHeader}:${rawBody}`)
		.digest('hex')}`;

	const receivedBytes = new TextEncoder().encode(signatureHeader);
	const expectedBytes = new TextEncoder().encode(digest);

	if (receivedBytes.length !== expectedBytes.length) return false;

	return timingSafeEqual(receivedBytes, expectedBytes);
};
