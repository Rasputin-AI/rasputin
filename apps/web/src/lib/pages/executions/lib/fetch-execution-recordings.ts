import { api } from '~api';
import type { ExecutionRecordingListPayload } from '~core/data-types';

export const fetchExecutionRecordings = async (
	projectId: string,
	executionTypeId: string,
	cursor?: string,
): Promise<ExecutionRecordingListPayload> => {
	const { data, error } = await api
		.executionTypes({ projectId })({ executionTypeId })
		.recordings.get({
			query: cursor ? { cursor } : {},
		});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to fetch recordings');
	}

	return data.payload;
};
