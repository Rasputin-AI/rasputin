import { api } from '~api';
import type { ErrorGroupPendingResolutionSchema } from '~core/data-types';
import type { PendingResolutionType } from '~db/schemas';

type SetErrorGroupPendingResolutionResponse = {
	success: boolean;
	result: ErrorGroupPendingResolutionSchema | null;
	errorMessage?: string;
};

export const setErrorGroupPendingResolution = async (
	errorGroupId: string,
	type: PendingResolutionType,
	commitSha?: string,
): Promise<SetErrorGroupPendingResolutionResponse> => {
	const { data, error } = await api.errorGroups({ errorGroupId }).pendingResolution.post({
		type,
		commitSha,
	});

	if (error) {
		return {
			success: false,
			result: null,
			errorMessage: error.value.message ?? 'Failed to schedule deploy resolution',
		};
	}

	return {
		success: true,
		result: data.payload,
	};
};
