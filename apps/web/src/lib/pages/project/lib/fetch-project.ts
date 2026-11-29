import { api } from '~api';
import type { FetchProjectResponse } from '.';

export const fetchProject = async (projectId: string): Promise<FetchProjectResponse> => {
	const { data, error } = await api.projects({ projectId }).get();

	if (error) {
		return {
			errorMessage: error.value.message ?? 'Failed to fetch project',
			success: false,
			project: null,
		};
	}

	return {
		success: true,
		project: data.payload.project,
		errorMessage: undefined,
	};
};
