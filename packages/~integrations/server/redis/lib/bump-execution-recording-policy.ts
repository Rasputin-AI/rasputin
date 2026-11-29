import { randomUUID } from 'node:crypto';
import {
	EXECUTION_RECORDING_CACHE_INVALIDATE_ATTEMPTS,
	EXECUTION_RECORDING_CACHE_TIMEOUT_MS,
	EXECUTION_RECORDING_CACHE_TTL_MS,
	executionRecordingPolicyRevisionKey,
} from '~core/constants';
import { logger } from '~core/logger';
import type { Environment } from '~db/schemas/schema-primitives';
import { redis } from '../redis';
import { runBounded } from './run-bounded';

export const bumpExecutionRecordingPolicy = async (
	projectId: string,
	environment: Environment,
): Promise<void> => {
	const key = executionRecordingPolicyRevisionKey(projectId, environment);

	for (let attempt = 0; attempt < EXECUTION_RECORDING_CACHE_INVALIDATE_ATTEMPTS; attempt++) {
		const written = await runBounded(
			() => redis.set(key, randomUUID(), 'PX', EXECUTION_RECORDING_CACHE_TTL_MS),
			EXECUTION_RECORDING_CACHE_TIMEOUT_MS,
		);
		if (written !== undefined) return;
	}

	logger.warning('Failed to invalidate execution recording policy', undefined, {
		projectId,
		environment,
	});
};
