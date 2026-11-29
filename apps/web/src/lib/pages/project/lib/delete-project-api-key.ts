import { api } from '~api';
import type { DeleteProjectApiKeyResponse } from './project-page-types';

export const deleteProjectApiKey = async (
	projectId: string,
	apiKeyId: string,
): Promise<DeleteProjectApiKeyResponse> => {
	const { data, error } = await api.projects({ projectId }).apiKeys({ apiKeyId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to delete API key',
		};
	}

	return {
		success: data.payload.success,
	};
};
