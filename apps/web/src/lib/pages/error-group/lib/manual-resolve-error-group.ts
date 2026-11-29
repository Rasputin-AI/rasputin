import { api } from '~api';
import type { InvestigationActionResultSchema } from '~core/data-types';

type ManualResolveErrorGroupResponse = {
	success: boolean;
	result: InvestigationActionResultSchema | null;
	errorMessage?: string;
};

export const manualResolveErrorGroup = async (
	errorGroupId: string,
): Promise<ManualResolveErrorGroupResponse> => {
	const { data, error } = await api.errorGroups({ errorGroupId }).manualResolve.post();

	if (error) {
		return {
			success: false,
			result: null,
			errorMessage: error.value.message ?? 'Failed to manually resolve error',
		};
	}

	return {
		success: true,
		result: data.payload,
	};
};
