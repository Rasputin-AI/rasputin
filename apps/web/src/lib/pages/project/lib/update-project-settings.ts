import { api } from '~api';
import type { UpdateProjectSettingsResponse } from './project-page-types';

export const updateProjectSettings = async (input: {
	projectId: string;
	allowedOrigins: string[];
}): Promise<UpdateProjectSettingsResponse> => {
	const { data, error } = await api.projects({ projectId: input.projectId }).settings.patch({
		allowedOrigins: input.allowedOrigins,
	});

	if (error) {
		return {
			success: false,
			settings: null,
			errorMessage: error.value.message ?? 'Failed to update project settings',
		};
	}

	return {
		success: true,
		settings: data.payload.settings,
	};
};
