import type { Machine } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';
import { waitUntilReady } from './wait-until-ready';

export const createMachineFromSnapshot = async (params: {
	fromSnapshot: string;
	name?: string;
	isolated?: boolean;
}): Promise<Machine> => {
	const created = await getBoxdSdk().machines.create({
		fromSnapshot: params.fromSnapshot,
		name: params.name,
		isolated: params.isolated,
		org: getBoxdOrg(),
	});

	return waitUntilReady(created.id);
};
