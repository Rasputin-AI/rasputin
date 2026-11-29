import { api } from '~api';
import type { DeleteProjectResponse } from '.';

export const deleteProject = async (projectId: string): Promise<DeleteProjectResponse> => {
	const { data, error } = await api.projects({ projectId }).delete();

	if (error) {
		return {
			errorMessage: error.value.message ?? 'Failed to delete project',
			success: false,
		};
	}

	return {
		success: data.payload.success,
	};
};
