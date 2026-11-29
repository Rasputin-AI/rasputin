import type { Environment } from '~db/schemas/schema-primitives';
import { hashValue } from '~utils/crypto';

export const sdkInstanceMetadataFingerprint = (input: {
	environment: Environment;
	sdkName: string;
	sdkVersion: string;
	release: string;
	pid: number | null;
	startedAt: string;
	reportedMode: string;
	reportedSettings: unknown;
	capabilities: string[];
}): string =>
	hashValue(
		JSON.stringify({
			environment: input.environment,
			sdkName: input.sdkName,
			sdkVersion: input.sdkVersion,
			release: input.release,
			pid: input.pid,
			startedAt: input.startedAt,
			reportedMode: input.reportedMode,
			reportedSettings: input.reportedSettings,
			capabilities: [...input.capabilities].sort(),
		}),
		'sha256',
	);
