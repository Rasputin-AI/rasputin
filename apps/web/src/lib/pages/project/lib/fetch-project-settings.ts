import { api } from '~api';
import type { FetchProjectSettingsResponse } from './project-page-types';

export const fetchProjectSettings = async (
	projectId: string,
): Promise<FetchProjectSettingsResponse> => {
	const { data, error } = await api.projects({ projectId }).settings.get();

	if (error) {
		return {
			success: false,
			dsns: [],
			apiKeys: [],
			errorMessage: error.value.message ?? 'Failed to fetch project settings',
		};
	}

	return {
		success: true,
		dsns: data.payload.dsns,
		apiKeys: data.payload.apiKeys,
	};
};
