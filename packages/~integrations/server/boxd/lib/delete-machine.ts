import { NotFoundError } from '@boxd-sh/sdk';
import { getBoxdSdk } from './init-boxd-client';

export const deleteMachine = async (id: string): Promise<'deleted' | 'missing'> => {
	try {
		await getBoxdSdk().machines.delete(id);
		return 'deleted';
	} catch (error) {
		if (error instanceof NotFoundError) return 'missing';
		throw error;
	}
};
