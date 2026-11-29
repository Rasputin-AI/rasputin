import type { Machine } from '@boxd-sh/sdk';
import { getBoxdSdk } from './init-boxd-client';

export const getMachine = async (idOrName: string): Promise<Machine> => {
	return await getBoxdSdk().machines.get(idOrName);
};
