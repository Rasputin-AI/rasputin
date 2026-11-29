import { api } from '~api';
import type { CreateProjectDsnResponse } from './project-page-types';

export const createProjectDsn = async (projectId: string): Promise<CreateProjectDsnResponse> => {
	const { data, error } = await api.projects({ projectId }).dsns.post();

	if (error) {
		return {
			success: false,
			dsn: null,
			errorMessage: error.value.message ?? 'Failed to create DSN',
		};
	}

	return {
		success: true,
		dsn: data.payload.dsn,
	};
};
