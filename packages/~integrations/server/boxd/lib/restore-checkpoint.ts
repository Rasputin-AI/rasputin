import { getBoxdSdk } from './init-boxd-client';
import { waitUntilReady } from './wait-until-ready';

export const restoreCheckpoint = async (machineId: string, name: string): Promise<void> => {
	await getBoxdSdk().machines.checkpoints.restore(machineId, name);
	await waitUntilReady(machineId);
};
