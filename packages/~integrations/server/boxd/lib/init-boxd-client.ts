import { Boxd as SdkBoxd } from '@boxd-sh/sdk';
import {
	SANDBOX_INVESTIGATION_TIMEOUT_MS,
	SANDBOX_SNAPSHOT_READY_TIMEOUT_MS,
} from '~core/constants';
import env from '~env';

let sdk: SdkBoxd | undefined;
let org: string | undefined;

export const getBoxdSdk = (): SdkBoxd => {
	if (!sdk) throw new Error('Boxd is not initialized');
	return sdk;
};

export const getBoxdOrg = (): string => {
	if (!org) throw new Error('Boxd is not initialized');
	return org;
};

export const initBoxdClient = async (): Promise<void> => {
	if (!env.features.sandboxInvestigations) return;

	const apiKey = env.boxd.API_KEY;
	const slug = env.boxd.SLUG;

	if (!apiKey) throw new Error('BOXD_API_KEY is not set');
	if (!slug) throw new Error('BOXD_SLUG is not set');

	sdk = new SdkBoxd({
		apiKey,
		timeout: Math.max(SANDBOX_SNAPSHOT_READY_TIMEOUT_MS, SANDBOX_INVESTIGATION_TIMEOUT_MS) + 30_000,
	});

	org = slug;
};
