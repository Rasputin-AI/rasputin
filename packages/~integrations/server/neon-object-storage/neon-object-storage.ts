import { download } from './lib/download';
import { initNeonObjectStorageClient } from './lib/init-neon-object-storage-client';
import { upload } from './lib/upload';

export class NeonObjectStorage {
	static init = initNeonObjectStorageClient;
	static upload = upload;
	static download = download;
}

await NeonObjectStorage.init();
