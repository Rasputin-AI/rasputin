import { api } from '~api';
import type { ProjectSchema } from '~db/schemas';
import type { FetchProjectsResponse } from '.';

function isFullProject(project: { id: string; name: string }): project is ProjectSchema {
	return 'organization_id' in project;
}

export const fetchProjects = async (): Promise<FetchProjectsResponse> => {
	const { data, error } = await api.projects.get();

	if (error) {
		return {
			projects: [],
			errorMessage: error.value.message ?? 'Failed to fetch projects',
			success: false,
		};
	}

	return {
		projects: data.payload.filter(isFullProject),
		success: true,
	};
};
