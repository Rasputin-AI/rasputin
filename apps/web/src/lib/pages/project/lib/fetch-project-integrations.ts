import { api } from '~api';
import type { FetchProjectIntegrationsResponse } from './project-page-types';

export const fetchProjectIntegrations = async (
	projectId: string,
): Promise<FetchProjectIntegrationsResponse> => {
	const { data, error } = await api.projects({ projectId }).integrations.get();

	if (error) {
		return {
			success: false,
			githubIntegration: null,
			discordIntegration: null,
			slackIntegration: null,
			errorMessage: error.value.message ?? 'Failed to fetch API keys',
		};
	}

	return {
		success: true,
		githubIntegration: data.payload.githubIntegration,
		discordIntegration: data.payload.discordIntegration,
		slackIntegration: data.payload.slackIntegration,
	};
};
