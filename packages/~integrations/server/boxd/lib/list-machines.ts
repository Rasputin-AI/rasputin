import type { Machine } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';

export const listMachines = async (): Promise<Machine[]> => {
	const machines = await getBoxdSdk().machines.list({ org: getBoxdOrg() });
	return machines;
};
