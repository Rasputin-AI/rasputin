import { verifyKey } from 'discord-interactions';
import env from '~env';

export const verifyInteractionRequest = async (
	rawBody: string,
	signature: string,
	timestamp: string,
): Promise<boolean> => {
	const publicKey = env.discord.PUBLIC_KEY;
	if (!publicKey) return false;

	return await verifyKey(rawBody, signature, timestamp, publicKey);
};
