import { getBoxdSdk } from './init-boxd-client';

export const uploadFile = async (
	machineId: string,
	path: string,
	contents: string | Uint8Array,
): Promise<number> => {
	const source = typeof contents === 'string' ? new TextEncoder().encode(contents) : contents;
	return await getBoxdSdk().machines.files.upload(machineId, path, source);
};
