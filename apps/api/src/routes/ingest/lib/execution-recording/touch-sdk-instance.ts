import type { Kysely } from 'kysely';
import type { StringCache } from '@/lib/string-cache';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { sdkInstanceMetadataFingerprint } from './sdk-instance-fingerprint';
import { upsertSdkInstance } from './upsert-sdk-presence';

type TouchSdkInstanceInput = {
	organizationId: string;
	projectId: string;
	instanceId: string;
	environment: Environment;
	sdkName: string;
	sdkVersion: string;
	release: string;
	pid: number | null;
	startedAt: Date;
	lastSeenAt: Date;
	reportedMode: 'full' | 'adaptive';
	reportedSettings: unknown;
	capabilities: string[];
};

type SdkInstanceTouch = {
	kind: 'register' | 'skip';
	key: string;
	fingerprint: string;
};

const fingerprintKey = (projectId: string, instanceId: string) =>
	`exec-rec:inst-fp:${projectId}:${instanceId}`;

export const touchSdkInstance = async (
	executor: Kysely<DB>,
	cache: StringCache,
	input: TouchSdkInstanceInput,
): Promise<SdkInstanceTouch> => {
	const fingerprint = sdkInstanceMetadataFingerprint({
		environment: input.environment,
		sdkName: input.sdkName,
		sdkVersion: input.sdkVersion,
		release: input.release,
		pid: input.pid,
		startedAt: input.startedAt.toISOString(),
		reportedMode: input.reportedMode,
		reportedSettings: input.reportedSettings,
		capabilities: input.capabilities,
	});

	const key = fingerprintKey(input.projectId, input.instanceId);
	if ((await cache.get(key)) === fingerprint) {
		return { kind: 'skip', key, fingerprint };
	}

	await upsertSdkInstance(executor, input);
	return { kind: 'register', key, fingerprint };
};
