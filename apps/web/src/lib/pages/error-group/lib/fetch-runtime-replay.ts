import { api } from '~api';
import type { ErrorGroupRuntimeReplaySchema } from '~core/data-types';

type FetchRuntimeReplayResponse = {
	runtimeState: ErrorGroupRuntimeReplaySchema['runtime_state'];
	reason: string | null;
	success: boolean;
};

export const fetchRuntimeReplay = async (input: {
	errorGroupId: string;
	occurrenceId: string;
}): Promise<FetchRuntimeReplayResponse> => {
	const { data, error } = await api
		.errorGroups({ errorGroupId: input.errorGroupId })
		.runtimeReplay.get({
			query: { occurrenceId: input.occurrenceId },
		});

	if (error) {
		return {
			runtimeState: null,
			reason: 'request_failed',
			success: false,
		};
	}

	return {
		runtimeState: data.payload.runtime_state,
		reason: data.payload.reason,
		success: true,
	};
};
