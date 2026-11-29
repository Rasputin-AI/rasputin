import type { Checkpoint } from '@boxd-sh/sdk';
import { SANDBOX_CHECKPOINT_READY_TIMEOUT_MS } from '~core/constants';
import { getBoxdSdk } from './init-boxd-client';
import { waitForArtifact } from './wait-for-artifact';

export const saveCheckpoint = async (machineId: string, name: string): Promise<Checkpoint> => {
	await getBoxdSdk().machines.checkpoints.create(machineId, name);

	return await waitForArtifact(
		`checkpoint ${name}`,
		async () => {
			const checkpoints = await getBoxdSdk().machines.checkpoints.list(machineId);
			const checkpoint = checkpoints.find((entry) => entry.name === name);
			if (!checkpoint) throw new Error(`checkpoint ${name} was not created`);
			return checkpoint;
		},
		SANDBOX_CHECKPOINT_READY_TIMEOUT_MS,
	);
};
