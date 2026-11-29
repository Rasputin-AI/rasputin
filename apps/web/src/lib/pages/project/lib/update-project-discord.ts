import { api } from '~api';
import type { UpdateProjectDiscordResponse } from './project-page-types';

export const updateProjectDiscord = async (input: {
	projectId: string;
	channel_id: string | null;
}): Promise<UpdateProjectDiscordResponse> => {
	const { projectId, channel_id } = input;
	const { data, error } = await api.projects({ projectId }).discord.patch({ channel_id });

	if (error) {
		return {
			success: false,
			discordIntegration: null,
			errorMessage: error.value.message ?? 'Failed to update project Discord settings',
		};
	}

	return {
		success: true,
		discordIntegration: data.payload.discordIntegration,
	};
};
