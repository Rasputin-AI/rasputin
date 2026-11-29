import { api } from '~api';

export const cancelExecutionRecordingSession = async (input: {
	projectId: string;
	sessionId: string;
}): Promise<void> => {
	const { error } = await api
		.executionRecordingSessions({ projectId: input.projectId })({ sessionId: input.sessionId })
		.cancel.post();

	if (error) {
		throw new Error(error.value.message ?? 'Failed to cancel capture');
	}
};
