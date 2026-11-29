import { gunzipSync } from 'node:zlib';

export const parseGzipJsonBody = async (request: Request): Promise<unknown | undefined> => {
	if (request.headers.get('content-encoding') !== 'gzip') return;
	const raw = new Uint8Array(await request.arrayBuffer());
	return JSON.parse(gunzipSync(raw).toString('utf8'));
};
