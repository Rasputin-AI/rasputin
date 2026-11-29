export const toBuffer = (data: Buffer | string | Uint8Array): Buffer => {
	if (Buffer.isBuffer(data)) return data;
	if (typeof data === 'string') return Buffer.from(data);
	return Buffer.from(data);
};

export const encodeJsonBase64Url = (value: object): string => {
	return Buffer.from(JSON.stringify(value)).toString('base64url');
};
