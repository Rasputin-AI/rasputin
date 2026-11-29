export type NeonObjectStorageUploadInput = {
	bucket: string;
	key: string;
	body: Uint8Array;
	contentType: string;
};

export type NeonObjectStorageDownloadInput = {
	bucket: string;
	key: string;
};
