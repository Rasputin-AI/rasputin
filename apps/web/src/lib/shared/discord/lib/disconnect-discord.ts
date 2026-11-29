import { api } from '~api';

export const disconnectDiscord = async (
	connectionId: string,
): Promise<{
	success: boolean;
	errorMessage?: string;
}> => {
	const { data, error } = await api.discord.connections({ connectionId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to disconnect Discord',
		};
	}

	return {
		success: data.payload.success,
	};
};
