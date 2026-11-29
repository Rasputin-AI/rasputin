import env from '~env';
import { hashSensitiveValue } from '~utils/crypto';

export const getServerPassword = async (machineId: string): Promise<string> => {
	const pepper = await env.core.OPENCODE_SERVER_HASH_PEPPER;
	if (!pepper) throw new Error('OPENCODE_SERVER_HASH_PEPPER is not set');
	return hashSensitiveValue(`rasputin:opencode:${machineId}`, pepper);
};
