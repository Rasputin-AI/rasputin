import { api } from '~api';

export const disconnectSlack = async (
	connectionId: string,
): Promise<{
	success: boolean;
	errorMessage?: string;
}> => {
	const { data, error } = await api.slack.connections({ connectionId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to disconnect Slack',
		};
	}

	return {
		success: data.payload.success,
	};
};
