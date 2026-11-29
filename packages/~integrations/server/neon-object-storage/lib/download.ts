import { filesForBucket } from './init-neon-object-storage-client';
import type { NeonObjectStorageDownloadInput } from './neon-object-storage-types';

export const download = async (input: NeonObjectStorageDownloadInput): Promise<Uint8Array> => {
	const key = input.key.replace(/^\/+/, '');
	const file = await filesForBucket(input.bucket).download(key);
	return new Uint8Array(await file.arrayBuffer());
};
