import { api } from '~api';

export const connectToolkit = async (
	toolkitSlug: string,
	displayName: string,
	returnTo: string,
): Promise<{
	success: boolean;
	url: string | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.toolkits.connectUrl.get({
		query: { toolkit: toolkitSlug, displayName, returnTo },
	});

	if (error) {
		return {
			success: false,
			url: null,
			errorMessage: error.value.message ?? 'Failed to start toolkit connection',
		};
	}

	return {
		success: true,
		url: data.payload.url,
	};
};
