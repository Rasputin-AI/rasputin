import { api } from '~api';

export const connectGithub = async (
	returnTo: string,
): Promise<{
	success: boolean;
	url: string | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.github.installUrl.get({ query: { returnTo } });

	if (error) {
		return {
			success: false,
			url: null,
			errorMessage: error.value.message ?? 'Failed to start GitHub connection',
		};
	}

	return {
		success: true,
		url: data.payload.url,
	};
};
