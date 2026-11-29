import { randomUUID } from 'node:crypto';
import type { StringCache } from '@/lib/string-cache';
import {
	EXECUTION_RECORDING_CACHE_TTL_MS,
	executionRecordingPolicyRevisionKey,
	executionRecordingPolicySnapshotKey,
} from '~core/constants';
import type { Environment } from '~db/schemas/schema-primitives';
import {
	type ExecutionRecordingPolicyLoad,
	type ExecutionRecordingPolicySnapshot,
	filterEffectiveExecutionRecordingPolicy,
	parseExecutionRecordingPolicySnapshot,
} from './execution-recording-policy';

const inflight = new Map<string, Promise<ExecutionRecordingPolicySnapshot>>();

const scopeKey = (projectId: string, environment: Environment) => `${projectId}\0${environment}`;

const readRevision = async (
	cache: StringCache,
	projectId: string,
	environment: Environment,
): Promise<string | null | undefined> => {
	const key = executionRecordingPolicyRevisionKey(projectId, environment);

	const existing = await cache.get(key);
	if (existing !== null) return existing;

	const generated = randomUUID();
	const created = await cache.setIfAbsent(key, generated, EXECUTION_RECORDING_CACHE_TTL_MS);
	if (created === undefined) return undefined;

	const current = await cache.get(key);
	if (current === undefined) return undefined;

	return current ?? generated;
};

const loadOnce = (
	projectId: string,
	environment: Environment,
	revision: string,
	work: () => Promise<ExecutionRecordingPolicySnapshot>,
): Promise<ExecutionRecordingPolicySnapshot> => {
	const key = `${scopeKey(projectId, environment)}\0${revision}`;

	const existing = inflight.get(key);
	if (existing) return existing;

	const pending = work().finally(() => {
		if (inflight.get(key) === pending) inflight.delete(key);
	});

	inflight.set(key, pending);
	return pending;
};

const publishSnapshot = async (
	cache: StringCache,
	projectId: string,
	environment: Environment,
	snapshot: ExecutionRecordingPolicySnapshot,
) => {
	const current = await cache.get(executionRecordingPolicyRevisionKey(projectId, environment));
	if (current !== snapshot.revision) return;

	await cache.set(
		executionRecordingPolicySnapshotKey(projectId, environment, snapshot.revision),
		JSON.stringify(snapshot),
		EXECUTION_RECORDING_CACHE_TTL_MS,
	);
};

export const resetExecutionRecordingPolicyLoads = () => {
	inflight.clear();
};

export const loadExecutionRecordingPolicy = async (input: {
	projectId: string;
	environment: Environment;
	now: Date;
	cache: StringCache;
	loadSql: (revision: string) => Promise<ExecutionRecordingPolicySnapshot>;
}): Promise<ExecutionRecordingPolicyLoad> => {
	const revision = await readRevision(input.cache, input.projectId, input.environment);

	if (revision === undefined) return { kind: 'unavailable' };
	if (revision === null) return { kind: 'unavailable' };

	const cached = await input.cache.get(
		executionRecordingPolicySnapshotKey(input.projectId, input.environment, revision),
	);

	if (cached === undefined) return { kind: 'unavailable' };

	if (cached !== null) {
		const parsed = parseExecutionRecordingPolicySnapshot(cached);
		if (parsed) {
			return {
				kind: 'ready',
				source: 'hit',
				snapshot: filterEffectiveExecutionRecordingPolicy(parsed, input.now),
			};
		}
	}

	const snapshot = await loadOnce(input.projectId, input.environment, revision, () =>
		input.loadSql(revision),
	);

	await publishSnapshot(input.cache, input.projectId, input.environment, snapshot);

	return {
		kind: 'ready',
		source: 'miss',
		snapshot: filterEffectiveExecutionRecordingPolicy(snapshot, input.now),
	};
};
