import type { Snapshot } from '@boxd-sh/sdk';
import { NotFoundError } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';

export const findSnapshot = async (name: string): Promise<Snapshot | null> => {
	try {
		return await getBoxdSdk().snapshots.get(name, { org: getBoxdOrg() });
	} catch (error) {
		if (error instanceof NotFoundError) return null;
		throw error;
	}
};
