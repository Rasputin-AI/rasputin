import { api } from '~api';
import type { DeleteProjectDsnResponse } from './project-page-types';

export const deleteProjectDsn = async (
	projectId: string,
	dsnId: string,
): Promise<DeleteProjectDsnResponse> => {
	const { data, error } = await api.projects({ projectId }).dsns({ dsnId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to delete DSN',
		};
	}

	return {
		success: data.payload.success,
	};
};
