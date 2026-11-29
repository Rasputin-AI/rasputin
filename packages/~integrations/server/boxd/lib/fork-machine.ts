import type { Machine } from '@boxd-sh/sdk';
import { getBoxdSdk } from './init-boxd-client';
import { waitUntilReady } from './wait-until-ready';

export const forkMachine = async (
	id: string,
	params: { name?: string; isolated?: boolean } = {},
): Promise<Machine> => {
	const created = await getBoxdSdk().machines.fork(id, params);
	return waitUntilReady(created.id);
};
