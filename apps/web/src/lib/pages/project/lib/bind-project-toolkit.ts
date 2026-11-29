import { api } from '~api';

export const bindProjectToolkit = async (
	projectId: string,
	connectionId: string,
): Promise<{
	success: boolean;
	errorMessage?: string;
}> => {
	const { error } = await api.projects({ projectId }).toolkitBindings({ connectionId }).put();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to enable investigation tool',
		};
	}

	return { success: true };
};
