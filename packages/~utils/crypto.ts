import {
	createCipheriv,
	createDecipheriv,
	createHash,
	createHmac,
	createSecretKey,
	randomBytes,
} from 'node:crypto';

const AES_GCM_IV_LENGTH = 12;
const AES_GCM_AUTH_TAG_LENGTH = 16;

const toBytes = (value: Buffer): Uint8Array => Uint8Array.from(value);

const aesKeyFromPepper = (pepper: string) => {
	return createSecretKey(Uint8Array.from(createHash('sha256').update(pepper).digest()));
};

const concatBytes = (parts: Uint8Array[]): Uint8Array => {
	const packed = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let offset = 0;
	for (const part of parts) {
		packed.set(part, offset);
		offset += part.length;
	}
	return packed;
};

export const generateRandomBase64UrlString = (length: number = 32): string => {
	return randomBytes(length).toString('base64url');
};

export const hashSensitiveValue = (
	value: string,
	pepper: string,
	algorithm: string = 'sha256',
): string => {
	return createHmac(algorithm, pepper).update(value).digest('hex');
};

export const hashValue = (value: string, algorithm: string): string => {
	return createHash(algorithm).update(value).digest('hex');
};

export const sha256Hex = (value: string | Uint8Array): string => {
	return createHash('sha256').update(value).digest('hex');
};

export const encryptSensitiveValue = (value: string, pepper: string): string => {
	const iv = toBytes(randomBytes(AES_GCM_IV_LENGTH));
	const cipher = createCipheriv('aes-256-gcm', aesKeyFromPepper(pepper), iv);
	const ciphertext = concatBytes([toBytes(cipher.update(value, 'utf8')), toBytes(cipher.final())]);
	return Buffer.from(concatBytes([iv, toBytes(cipher.getAuthTag()), ciphertext])).toString(
		'base64url',
	);
};

export const decryptSensitiveValue = (encrypted: string, pepper: string): string => {
	const payload = toBytes(Buffer.from(encrypted, 'base64url'));
	if (payload.length <= AES_GCM_IV_LENGTH + AES_GCM_AUTH_TAG_LENGTH) {
		throw new Error('Encrypted value is too short');
	}

	const iv = payload.subarray(0, AES_GCM_IV_LENGTH);
	const tag = payload.subarray(AES_GCM_IV_LENGTH, AES_GCM_IV_LENGTH + AES_GCM_AUTH_TAG_LENGTH);
	const ciphertext = payload.subarray(AES_GCM_IV_LENGTH + AES_GCM_AUTH_TAG_LENGTH);
	const decipher = createDecipheriv('aes-256-gcm', aesKeyFromPepper(pepper), iv);
	decipher.setAuthTag(tag);
	return Buffer.from(
		concatBytes([toBytes(decipher.update(ciphertext)), toBytes(decipher.final())]),
	).toString('utf8');
};
