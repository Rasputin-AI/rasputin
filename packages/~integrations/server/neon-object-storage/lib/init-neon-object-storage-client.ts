import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';
import env from '~env';

let accessKeyId: string | undefined;
let secretAccessKey: string | undefined;
let endpoint: string | undefined;
let publicEndpoint: string | undefined;
let region: string | undefined;

const clients = new Map<string, Files>();

export const initNeonObjectStorageClient = async (): Promise<void> => {
	const { ACCESS_KEY_ID, SECRET_ACCESS_KEY, ENDPOINT_URL, PUBLIC_ENDPOINT_URL, REGION } =
		env.neonObjectStorage;

	if (!ACCESS_KEY_ID) throw new Error('AWS_ACCESS_KEY_ID is not set');
	if (!SECRET_ACCESS_KEY) throw new Error('AWS_SECRET_ACCESS_KEY is not set');
	if (!ENDPOINT_URL) throw new Error('AWS_ENDPOINT_URL_S3 is not set');

	accessKeyId = ACCESS_KEY_ID;
	secretAccessKey = SECRET_ACCESS_KEY;
	endpoint = ENDPOINT_URL.replace(/\/+$/, '');
	publicEndpoint = (PUBLIC_ENDPOINT_URL ?? ENDPOINT_URL).replace(/\/+$/, '');
	region = REGION;
};

export const getNeonObjectStoragePublicEndpoint = (): string => {
	if (!publicEndpoint) throw new Error('Neon Object Storage is not initialized');
	return publicEndpoint;
};

export const filesForBucket = (bucket: string): Files => {
	if (!accessKeyId || !secretAccessKey || !endpoint || !region) {
		throw new Error('Neon Object Storage is not initialized');
	}

	const existing = clients.get(bucket);
	if (existing) return existing;

	const files = new Files({
		adapter: neon({
			bucket,
			endpoint,
			region,
			accessKeyId,
			secretAccessKey,
		}),
	});

	clients.set(bucket, files);
	return files;
};
