import { randomBytes } from 'node:crypto';
import { sha256Hex } from '../../../../~utils/crypto';

export const createUploadToken = (): { token: string; hash: string } => {
	const token = randomBytes(32).toString('base64url');
	return { token, hash: sha256Hex(token) };
};
