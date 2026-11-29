import { api } from '~api';
import type { CreateProjectApiKeyResponse } from './project-page-types';

export const createProjectApiKey = async (input: {
	projectId: string;
	name: string;
}): Promise<CreateProjectApiKeyResponse> => {
	const { data, error } = await api.projects({ projectId: input.projectId }).apiKeys.post({
		name: input.name,
	});

	if (error) {
		return {
			success: false,
			api_key: null,
			apiKey: null,
			errorMessage: error.value.message ?? 'Failed to create API key',
		};
	}

	return {
		success: true,
		api_key: data.payload.api_key,
		apiKey: data.payload.apiKey,
	};
};
