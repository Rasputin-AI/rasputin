import { afterEach, describe, expect, test } from 'bun:test';
import {
	EXECUTION_RECORDING_CACHE_TTL_MS,
	executionRecordingPolicyRevisionKey,
	executionRecordingPolicySnapshotKey,
} from '~core/constants';
import {
	createMemoryStringCache,
	createUnavailableStringCache,
} from '../../../../lib/tests/string-cache-test-helpers';
import type { ExecutionRecordingPolicySnapshot } from '../execution-recording/execution-recording-policy';
import {
	loadExecutionRecordingPolicy,
	resetExecutionRecordingPolicyLoads,
} from '../execution-recording/execution-recording-policy-cache';

const now = new Date('2026-10-18T12:00:00.000Z');
const later = new Date(now.getTime() + 60_000).toISOString();

const snapshot = (
	revision: string,
	activations: ExecutionRecordingPolicySnapshot['activations'] = [],
	sessions: ExecutionRecordingPolicySnapshot['sessions'] = [],
): ExecutionRecordingPolicySnapshot => ({ revision, activations, sessions });

const session = (
	overrides?: Partial<ExecutionRecordingPolicySnapshot['sessions'][number]>,
): ExecutionRecordingPolicySnapshot['sessions'][number] => ({
	id: 's1',
	execution_key: 'job:sync',
	status: 'active',
	expires_at: later,
	requested_count: 3,
	overrides: null,
	...overrides,
});

afterEach(() => {
	resetExecutionRecordingPolicyLoads();
});

describe('loadExecutionRecordingPolicy', () => {
	test('caches empty snapshots so idle polls skip SQL', async () => {
		const cache = createMemoryStringCache();
		let loads = 0;

		const first = await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) => {
				loads += 1;
				return snapshot(revision);
			},
		});
		const second = await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async () => {
				throw new Error('should not reload an empty snapshot');
			},
		});

		expect(first.kind).toBe('ready');
		if (first.kind !== 'ready') throw new Error('expected ready policy');
		expect(first.source).toBe('miss');
		expect(first.snapshot.activations).toEqual([]);
		expect(first.snapshot.sessions).toEqual([]);
		expect(second.kind).toBe('ready');
		if (second.kind !== 'ready') throw new Error('expected ready policy');
		expect(second.source).toBe('hit');
		expect(second.snapshot.revision).toBe(first.snapshot.revision);
		expect(loads).toBe(1);
	});

	test('filters elapsed sessions even when the worker has not updated status', async () => {
		const cache = createMemoryStringCache();
		const loaded = await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) =>
				snapshot(
					revision,
					[],
					[session({ expires_at: new Date(now.getTime() - 1).toISOString() })],
				),
		});

		expect(loaded.kind).toBe('ready');
		if (loaded.kind !== 'ready') throw new Error('expected ready policy');
		expect(loaded.snapshot.sessions).toEqual([]);
	});

	test('creates a fresh revision instead of reusing a default generation', async () => {
		const cache = createMemoryStringCache();
		const revisions = new Set<string>();

		await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) => {
				revisions.add(revision);
				return snapshot(revision);
			},
		});

		const stored = await cache.get(executionRecordingPolicyRevisionKey('p1', 'production'));
		expect(stored).toBeTruthy();
		expect(stored).not.toBe('1');
		expect(revisions.has(stored ?? '')).toBe(true);
	});

	test('a load started before a bump does not publish into the new revision', async () => {
		const cache = createMemoryStringCache();
		const revisionKey = executionRecordingPolicyRevisionKey('p1', 'production');
		await cache.set(revisionKey, 'rev-old', EXECUTION_RECORDING_CACHE_TTL_MS);

		let releaseLoad = () => {};
		let started = () => {};
		const loadStarted = new Promise<void>((resolve) => {
			started = resolve;
		});
		const blocked = new Promise<void>((resolve) => {
			releaseLoad = resolve;
		});

		const firstLoad = loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) => {
				started();
				await blocked;
				return snapshot(revision, [{ execution_key: 'http:GET:/old', expires_at: later }]);
			},
		});

		await loadStarted;
		await cache.set(revisionKey, 'rev-new', EXECUTION_RECORDING_CACHE_TTL_MS);
		releaseLoad();
		await firstLoad;

		expect(
			await cache.get(executionRecordingPolicySnapshotKey('p1', 'production', 'rev-new')),
		).toBe(null);

		const second = await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) =>
				snapshot(revision, [{ execution_key: 'http:GET:/new', expires_at: later }]),
		});

		expect(second.kind).toBe('ready');
		if (second.kind !== 'ready') throw new Error('expected ready policy');
		expect(second.source).toBe('miss');
		expect(second.snapshot.activations).toEqual([
			{ execution_key: 'http:GET:/new', expires_at: later },
		]);
	});

	test('a load after a bump does not join an in-flight load for the previous revision', async () => {
		const cache = createMemoryStringCache();
		const revisionKey = executionRecordingPolicyRevisionKey('p1', 'production');
		await cache.set(revisionKey, 'rev-old', EXECUTION_RECORDING_CACHE_TTL_MS);

		let releaseLoad = () => {};
		let started = () => {};
		const loadStarted = new Promise<void>((resolve) => {
			started = resolve;
		});
		const blocked = new Promise<void>((resolve) => {
			releaseLoad = resolve;
		});

		const firstLoad = loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) => {
				started();
				await blocked;
				return snapshot(revision);
			},
		});

		await loadStarted;
		await cache.set(revisionKey, 'rev-new', EXECUTION_RECORDING_CACHE_TTL_MS);

		const secondLoad = loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache,
			loadSql: async (revision) => snapshot(revision, [], [session()]),
		});

		releaseLoad();
		const [first, second] = await Promise.all([firstLoad, secondLoad]);

		expect(first.kind).toBe('ready');
		if (first.kind !== 'ready') throw new Error('expected ready policy');
		expect(first.snapshot.sessions).toEqual([]);
		expect(second.kind).toBe('ready');
		if (second.kind !== 'ready') throw new Error('expected ready policy');
		expect(second.snapshot.sessions).toEqual([session()]);
		expect(second.snapshot.revision).toBe('rev-new');
	});

	test('cache unavailability falls back without treating Redis failure as success', async () => {
		let loads = 0;
		const loaded = await loadExecutionRecordingPolicy({
			projectId: 'p1',
			environment: 'production',
			now,
			cache: createUnavailableStringCache(),
			loadSql: async (revision) => {
				loads += 1;
				return snapshot(revision);
			},
		});

		expect(loaded).toEqual({ kind: 'unavailable' });
		expect(loads).toBe(0);
	});
});
