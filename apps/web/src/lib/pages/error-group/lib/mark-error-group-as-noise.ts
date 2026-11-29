import { api } from '~api';
import type { InvestigationActionResultSchema } from '~core/data-types';

export const markErrorGroupAsNoise = async (
	errorGroupId: string,
): Promise<{
	success: boolean;
	result: InvestigationActionResultSchema | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.errorGroups({ errorGroupId }).markAsNoise.post();

	if (error) {
		return {
			success: false,
			result: null,
			errorMessage: error.value.message ?? 'Could not mark this error as noise.',
		};
	}

	return { success: true, result: data.payload };
};
