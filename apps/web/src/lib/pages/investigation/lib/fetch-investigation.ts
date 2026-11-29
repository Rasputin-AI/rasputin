import { api } from '~api';
import type { FetchInvestigationResponse } from './investigation-page-types';

export const fetchInvestigation = async (
	investigationId: string,
): Promise<FetchInvestigationResponse> => {
	const { data, error } = await api.investigations({ investigationId }).get();

	if (error) {
		return {
			investigation: null,
			errorMessage: error.value.message ?? 'Failed to fetch investigation',
			success: false,
		};
	}

	return {
		investigation: data.payload,
		success: true,
	};
};
