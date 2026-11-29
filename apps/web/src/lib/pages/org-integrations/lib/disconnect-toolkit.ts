import { api } from '~api';

export const disconnectToolkit = async (
	connectionId: string,
): Promise<{
	success: boolean;
	errorMessage?: string;
}> => {
	const { data, error } = await api.toolkits.connections({ connectionId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to disconnect toolkit',
		};
	}

	return {
		success: data.payload.success,
	};
};
