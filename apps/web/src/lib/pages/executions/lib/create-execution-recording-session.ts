import { api } from '~api';
import type {
	CreateExecutionRecordingSessionPayload,
	ExecutionRecorderSettings,
} from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export const createExecutionRecordingSession = async (input: {
	projectId: string;
	environment: Environment;
	executionKey: string;
	count: number;
	durationMs: number;
	overrides?: ExecutionRecorderSettings;
}): Promise<CreateExecutionRecordingSessionPayload> => {
	const { data, error } = await api
		.executionRecordingSessions({ projectId: input.projectId })
		.post({
			environment: input.environment,
			execution_key: input.executionKey,
			count: input.count,
			duration_ms: input.durationMs,
			...(input.overrides ? { overrides: input.overrides } : {}),
		});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to start capture');
	}

	return data.payload;
};
