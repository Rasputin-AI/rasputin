import { api } from '~api';

export const connectSlack = async (
	returnTo: string,
): Promise<{
	success: boolean;
	url: string | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.slack.connectUrl.get({ query: { returnTo } });

	if (error) {
		return {
			success: false,
			url: null,
			errorMessage: error.value.message ?? 'Failed to start Slack connection',
		};
	}

	return {
		success: true,
		url: data.payload.url,
	};
};
