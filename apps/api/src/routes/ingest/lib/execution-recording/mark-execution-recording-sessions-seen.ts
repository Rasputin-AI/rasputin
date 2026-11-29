import type { StringCache } from '@/lib/string-cache';
import { executionRecordingSessionSeenKey } from '~core/constants';
import type { ExecutionRecordingLiveEvent } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export const markExecutionRecordingSessionsSeen = async (input: {
	cache: StringCache;
	environment: Environment;
	now: Date;
	sessions: Array<{ id: string; execution_key: string; expires_at: string }>;
}): Promise<ExecutionRecordingLiveEvent[]> => {
	const nowMs = input.now.getTime();

	const results = await Promise.all(
		input.sessions.map(async (session) => {
			const ttlMs = Date.parse(session.expires_at) - nowMs;
			if (!Number.isFinite(ttlMs) || ttlMs <= 0) return null;

			const created = await input.cache.setIfAbsent(
				executionRecordingSessionSeenKey(session.id),
				'1',
				ttlMs,
			);

			if (created !== true) return null;

			return {
				execution_key: session.execution_key,
				environment: input.environment,
				kind: 'session_seen',
			} satisfies ExecutionRecordingLiveEvent;
		}),
	);

	const newlySeen: ExecutionRecordingLiveEvent[] = [];

	for (const event of results) {
		if (event) newlySeen.push(event);
	}

	return newlySeen;
};
