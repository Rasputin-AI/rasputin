import type { SecretSetParams } from '@boxd-sh/sdk';
import { getBoxdOrg, getBoxdSdk } from './init-boxd-client';

export const setSecret = async (
	name: string,
	value: string,
	params: Omit<SecretSetParams, 'org'> = {},
): Promise<void> => {
	await getBoxdSdk().secrets.set(name, value, { ...params, org: getBoxdOrg() });
};
