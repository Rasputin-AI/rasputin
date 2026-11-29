import { api } from '~api';
import type { GithubStatus } from './github-types';

export const fetchGithubStatus = async (): Promise<{
	success: boolean;
	status: GithubStatus | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.github.status.get();

	if (error) {
		return {
			success: false,
			status: null,
			errorMessage: error.value.message ?? 'Failed to fetch GitHub status',
		};
	}

	return {
		success: true,
		status: data.payload,
	};
};
