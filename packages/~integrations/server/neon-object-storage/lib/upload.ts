import {
	filesForBucket,
	getNeonObjectStoragePublicEndpoint,
} from './init-neon-object-storage-client';
import type { NeonObjectStorageUploadInput } from './neon-object-storage-types';

export const upload = async (
	input: NeonObjectStorageUploadInput,
): Promise<{ key: string; url: string }> => {
	const key = input.key.replace(/^\/+/, '');

	await filesForBucket(input.bucket).upload(key, input.body, {
		contentType: input.contentType,
	});

	return { key, url: `${getNeonObjectStoragePublicEndpoint()}/${input.bucket}/${key}` };
};
