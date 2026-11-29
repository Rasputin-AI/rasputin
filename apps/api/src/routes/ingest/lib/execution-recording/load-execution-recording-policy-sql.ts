import type { Kysely } from 'kysely';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { ExecutionRecordingActivations, ExecutionRecordingSessions } from '~db/services';
import { clampSettingsOverrides } from './clamp-settings-overrides';
import type { ExecutionRecordingPolicySnapshot } from './execution-recording-policy';

export const loadExecutionRecordingPolicySql = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		environment: Environment;
		revision: string;
		now: Date;
	},
): Promise<ExecutionRecordingPolicySnapshot> => {
	const activations = await ExecutionRecordingActivations.listActive(executor, {
		projectId: input.projectId,
		environment: input.environment,
		now: input.now,
	});

	const sessions = await ExecutionRecordingSessions.listActive(executor, {
		projectId: input.projectId,
		environment: input.environment,
		now: input.now,
	});

	return {
		revision: input.revision,
		activations: activations.map((row) => ({
			execution_key: row.execution_key,
			expires_at: row.expires_at.toISOString(),
		})),
		sessions: sessions.map((row) => ({
			id: row.id,
			execution_key: row.execution_key,
			expires_at: row.expires_at.toISOString(),
			requested_count: row.requested_count,
			overrides: clampSettingsOverrides(row.settings_overrides),
			status: row.status,
		})),
	};
};
