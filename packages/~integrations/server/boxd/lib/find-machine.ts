import type { Machine } from '@boxd-sh/sdk';
import { NotFoundError } from '@boxd-sh/sdk';
import { getMachine } from './get-machine';

export const findMachine = async (idOrName: string): Promise<Machine | null> => {
	try {
		return await getMachine(idOrName);
	} catch (error) {
		if (error instanceof NotFoundError) return null;
		throw error;
	}
};
