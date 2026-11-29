import type { MachineUsageReport } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';

export const getMachineUsage = async (id: string): Promise<MachineUsageReport> => {
	return await getBoxdSdk().machines.usage(id, { org: getBoxdOrg() });
};
