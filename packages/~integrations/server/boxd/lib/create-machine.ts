import type { Machine } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';
import { waitUntilReady } from './wait-until-ready';

export const createMachine = async (
	params: { name?: string; isolated?: boolean } = {},
): Promise<Machine> => {
	const created = await getBoxdSdk().machines.create({
		name: params.name,
		isolated: params.isolated,
		org: getBoxdOrg(),
	});

	return waitUntilReady(created.id);
};
