import type { Checkpoint } from '@boxd-sh/sdk';
import { getBoxdSdk } from './init-boxd-client';

export const listCheckpoints = async (machineId: string): Promise<Checkpoint[]> => {
	const checkpoints = await getBoxdSdk().machines.checkpoints.list(machineId);
	return checkpoints;
};
