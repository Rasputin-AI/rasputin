import type { Machine } from '@boxd-sh/sdk';
import { SANDBOX_MACHINE_READY_TIMEOUT_MS } from '~core/constants';
import { getBoxdSdk } from './init-boxd-client';

export const waitUntilReady = async (
	id: string,
	timeoutMs: number = SANDBOX_MACHINE_READY_TIMEOUT_MS,
): Promise<Machine> => {
	return await getBoxdSdk().machines.waitUntilReady(id, { timeout: timeoutMs });
};
