import type { Snapshot } from '@boxd-sh/sdk';
import { SANDBOX_SNAPSHOT_READY_TIMEOUT_MS } from '~core/constants';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';
import { waitForArtifact } from './wait-for-artifact';

export const saveSnapshot = async (machineId: string, name: string): Promise<Snapshot> => {
	const created = await getBoxdSdk().snapshots.create(machineId, name);

	const ready = await waitForArtifact(
		`snapshot ${name}`,
		() => getBoxdSdk().snapshots.get(name, { org: getBoxdOrg() }),
		SANDBOX_SNAPSHOT_READY_TIMEOUT_MS,
	);

	return { ...ready, id: ready.id || created.id };
};
