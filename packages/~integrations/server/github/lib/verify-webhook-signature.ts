import { createHmac, timingSafeEqual } from 'node:crypto';

export const verifyWebhookSignature = (
	rawBody: string,
	signature: string | null,
	secret: string,
): boolean => {
	if (!signature) return false;

	const expected = `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
	const receivedBytes = new TextEncoder().encode(signature);
	const expectedBytes = new TextEncoder().encode(expected);

	if (receivedBytes.length !== expectedBytes.length) return false;

	return timingSafeEqual(receivedBytes, expectedBytes);
};
