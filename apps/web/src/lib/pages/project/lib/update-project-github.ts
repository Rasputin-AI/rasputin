import { projectContext } from '$lib/shared/stores';
import { api } from '~api';
import type { UpdateProjectGithubResponse } from './project-page-types';

export const updateProjectGithub = async (input: {
	projectId: string;
	github_installation_id: string | null;
	github_repo_full_name: string | null;
}): Promise<UpdateProjectGithubResponse> => {
	const { projectId, ...body } = input;
	const { data, error } = await api.projects({ projectId }).github.patch(body);

	if (error) {
		return {
			success: false,
			githubIntegration: null,
			errorMessage: error.value.message ?? 'Failed to update project GitHub settings',
		};
	}

	projectContext.setGithubRepoFullName(
		projectId,
		data.payload.githubIntegration?.config.repo_full_name ?? null,
	);

	return {
		success: true,
		githubIntegration: data.payload.githubIntegration,
	};
};
