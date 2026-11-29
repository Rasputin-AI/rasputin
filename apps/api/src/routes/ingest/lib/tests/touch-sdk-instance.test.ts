import { describe, expect, test } from 'bun:test';
import type { Kysely } from 'kysely';
import { EXECUTION_RECORDING_CACHE_TTL_MS } from '~core/constants';
import type { DB } from '~db';
import { createMemoryStringCache } from '../../../../lib/tests/string-cache-test-helpers';
import { sdkInstanceMetadataFingerprint } from '../execution-recording/sdk-instance-fingerprint';
import { touchSdkInstance } from '../execution-recording/touch-sdk-instance';

const now = new Date('2026-10-18T12:00:00.000Z');
const input = {
	organizationId: 'o1',
	projectId: 'p1',
	instanceId: 'i1',
	environment: 'production' as const,
	sdkName: '@rasputin-ai/node',
	sdkVersion: '1.0.0',
	release: 'abc',
	pid: 12,
	startedAt: now,
	lastSeenAt: now,
	reportedMode: 'full' as const,
	reportedSettings: { maxDepth: 3 },
	capabilities: ['manual_sessions'],
};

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

const fingerprintKey = 'exec-rec:inst-fp:p1:i1';

const insertExecutor = (onInsert: () => void) =>
	({
		insertInto: () => {
			onInsert();
			return {
				values: () => ({
					onConflict: () => ({
						execute: async () => undefined,
					}),
				}),
			};
		},
	}) as unknown as Kysely<DB>;

describe('sdkInstanceMetadataFingerprint', () => {
	const base = {
		environment: 'production' as const,
		sdkName: '@rasputin-ai/node',
		sdkVersion: '1.0.0',
		release: 'abc',
		pid: 12,
		startedAt: '2026-10-18T12:00:00.000Z',
		reportedSettings: { maxDepth: 3 },
		capabilities: ['manual_sessions'],
	};

	test('full and adaptive metadata differ so a mode change is written', () => {
		const full = sdkInstanceMetadataFingerprint({ ...base, reportedMode: 'full' });
		const adaptive = sdkInstanceMetadataFingerprint({ ...base, reportedMode: 'adaptive' });
		expect(full).not.toBe(adaptive);
		expect(sdkInstanceMetadataFingerprint({ ...base, reportedMode: 'full' })).toBe(full);
	});

	test('stable metadata does not include last_seen timestamps', () => {
		expect(sdkInstanceMetadataFingerprint({ ...base, reportedMode: 'full' })).toBe(
			sdkInstanceMetadataFingerprint({ ...base, reportedMode: 'full' }),
		);
	});
});

describe('touchSdkInstance', () => {
	test('skips SQL when the fingerprint marker is live', async () => {
		const cache = createMemoryStringCache();
		await cache.set(fingerprintKey, fingerprint, EXECUTION_RECORDING_CACHE_TTL_MS);
		let writes = 0;

		const result = await touchSdkInstance(
			insertExecutor(() => {
				writes += 1;
			}),
			cache,
			input,
		);

		expect(result.kind).toBe('skip');
		expect(writes).toBe(0);
	});

	test('upserts when the fingerprint marker is missing', async () => {
		const cache = createMemoryStringCache();
		let writes = 0;

		const result = await touchSdkInstance(
			insertExecutor(() => {
				writes += 1;
			}),
			cache,
			input,
		);

		expect(result.kind).toBe('register');
		expect(writes).toBe(1);
	});

	test('upserts when metadata no longer matches the cached fingerprint', async () => {
		const cache = createMemoryStringCache();
		await cache.set(fingerprintKey, 'stale-fingerprint', EXECUTION_RECORDING_CACHE_TTL_MS);
		let writes = 0;

		const result = await touchSdkInstance(
			insertExecutor(() => {
				writes += 1;
			}),
			cache,
			input,
		);

		expect(result.kind).toBe('register');
		expect(writes).toBe(1);
	});
});
