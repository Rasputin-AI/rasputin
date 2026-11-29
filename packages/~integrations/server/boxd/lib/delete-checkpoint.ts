import { NotFoundError } from '@boxd-sh/sdk';
import { getBoxdSdk } from './init-boxd-client';

export const deleteCheckpoint = async (
	machineId: string,
	name: string,
): Promise<'deleted' | 'missing'> => {
	try {
		await getBoxdSdk().machines.checkpoints.delete(machineId, name);
		return 'deleted';
	} catch (error) {
		if (error instanceof NotFoundError) return 'missing';
		throw error;
	}
};
