import { api } from '~api';
import type { FetchGithubReposResponse } from './project-page-types';

export const fetchGithubRepos = async (): Promise<FetchGithubReposResponse> => {
	const { data, error } = await api.github.repos.get();

	if (error) {
		return {
			success: false,
			repos: [],
			errorMessage: error.value.message ?? 'Failed to fetch GitHub repositories',
		};
	}

	return {
		success: true,
		repos: data.payload.repos,
	};
};
