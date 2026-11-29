import type { Kysely } from 'kysely';
import { publishExecutionRecordingCaptured } from '@/lib/execution-recording-live';
import type { StringCache } from '@/lib/string-cache';
import { SDK_INSTANCE_TOUCH_MS } from '~core/constants';
import { logger } from '~core/logger';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { ExecutionRecordingSessions } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import type { ExecutionRecordingPolicySnapshot } from './execution-recording-policy';
import { loadExecutionRecordingPolicy } from './execution-recording-policy-cache';
import { loadExecutionRecordingPolicySql } from './load-execution-recording-policy-sql';
import { markExecutionRecordingSessionsSeen } from './mark-execution-recording-sessions-seen';
import { touchSdkInstance } from './touch-sdk-instance';

type ExecutionRecordingSyncResult = {
	path: 'fast' | 'slow';
	server_time: string;
	activations: ExecutionRecordingPolicySnapshot['activations'];
	sessions: ExecutionRecordingPolicySnapshot['sessions'];
};

export const syncExecutionRecording = async (input: {
	db: Kysely<DB>;
	cache: StringCache;
	projectId: string;
	organizationId: string;
	environment: Environment;
	instance: {
		id: string;
		sdkName: string;
		sdkVersion: string;
		release: string;
		pid: number | null;
		startedAt: Date;
		reportedMode: 'full' | 'adaptive';
		reportedSettings: unknown;
		capabilities: string[];
	};
	now: Date;
	contextId?: string;
}): Promise<ExecutionRecordingSyncResult> => {
	const presence = {
		organizationId: input.organizationId,
		projectId: input.projectId,
		instanceId: input.instance.id,
		environment: input.environment,
		sdkName: input.instance.sdkName,
		sdkVersion: input.instance.sdkVersion,
		release: input.instance.release,
		pid: input.instance.pid,
		startedAt: input.instance.startedAt,
		lastSeenAt: input.now,
		reportedMode: input.instance.reportedMode,
		reportedSettings: input.instance.reportedSettings,
		capabilities: input.instance.capabilities,
	};

	const policy = await loadExecutionRecordingPolicy({
		projectId: input.projectId,
		environment: input.environment,
		now: input.now,
		cache: input.cache,
		loadSql: (revision) =>
			loadExecutionRecordingPolicySql(input.db, {
				projectId: input.projectId,
				environment: input.environment,
				revision,
				now: input.now,
			}),
	});

	const path = policy.kind === 'ready' ? 'fast' : 'slow';

	const publishPresence = async (observed: Awaited<ReturnType<typeof touchSdkInstance>>) => {
		// Do not refresh the skip marker on a hit, or last_seen would never move.
		if (observed.kind !== 'skip') {
			await input.cache.set(observed.key, observed.fingerprint, SDK_INSTANCE_TOUCH_MS);
		}
	};

	const finish = async (
		syncPath: 'fast' | 'slow',
		activations: ExecutionRecordingPolicySnapshot['activations'],
		sessions: ExecutionRecordingPolicySnapshot['sessions'],
	): Promise<ExecutionRecordingSyncResult> => {
		const newlySeen = await markExecutionRecordingSessionsSeen({
			cache: input.cache,
			environment: input.environment,
			now: input.now,
			sessions,
		});

		for (const event of newlySeen) {
			void publishExecutionRecordingCaptured(input.projectId, event);
		}

		return {
			path: syncPath,
			server_time: input.now.toISOString(),
			activations,
			sessions,
		};
	};

	if (path === 'fast' && policy.kind === 'ready') {
		const observed = await touchSdkInstance(input.db, input.cache, presence);
		await publishPresence(observed);
		logger.debug('Execution recording sync', input.contextId, {
			path,
			policy: policy.source,
			instance: observed.kind,
		});

		return finish(path, policy.snapshot.activations, policy.snapshot.sessions);
	}

	const expiredScopes = await ExecutionRecordingSessions.expireElapsed(input.db, {
		now: input.now,
		projectId: input.projectId,
		environment: input.environment,
	});

	for (const scope of expiredScopes) {
		await bumpExecutionRecordingPolicy(scope.projectId, scope.environment);
	}

	const snapshot = await loadExecutionRecordingPolicySql(input.db, {
		projectId: input.projectId,
		environment: input.environment,
		revision: 'unavailable',
		now: input.now,
	});

	const observed = await touchSdkInstance(input.db, input.cache, presence);
	await publishPresence(observed);

	logger.debug('Execution recording sync', input.contextId, {
		path: 'slow',
		policy: 'unavailable',
		instance: observed.kind,
	});

	return finish('slow', snapshot.activations, snapshot.sessions);
};
