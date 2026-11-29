import { api } from '~api';
import type { ExecutionRecordingReplay } from '~core/data-types';

export const fetchExecutionRecording = async (
	projectId: string,
	recordingId: string,
): Promise<ExecutionRecordingReplay> => {
	const { data, error } = await api.executionRecordings({ projectId })({ recordingId }).get();

	if (error) {
		throw new Error(error.value.message ?? 'Failed to fetch recording');
	}

	return data.payload;
};
