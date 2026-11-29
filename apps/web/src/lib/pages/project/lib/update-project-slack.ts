import { api } from '~api';
import type { UpdateProjectSlackResponse } from './project-page-types';

export const updateProjectSlack = async (input: {
	projectId: string;
	channel_id: string | null;
}): Promise<UpdateProjectSlackResponse> => {
	const { projectId, channel_id } = input;
	const { data, error } = await api.projects({ projectId }).slack.patch({ channel_id });

	if (error) {
		return {
			success: false,
			slackIntegration: null,
			errorMessage: error.value.message ?? 'Failed to update project Slack settings',
		};
	}

	return {
		success: true,
		slackIntegration: data.payload.slackIntegration,
	};
};
