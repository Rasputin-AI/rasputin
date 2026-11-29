import { getBoxdSdk } from './init-boxd-client';

export const setEgressAllow = async (id: string, hosts: string[]): Promise<void> => {
	await getBoxdSdk().machines.setEgressAllow(id, hosts);
};
