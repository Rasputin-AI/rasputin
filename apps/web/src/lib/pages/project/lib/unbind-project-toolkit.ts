import { api } from '~api';

export const unbindProjectToolkit = async (
	projectId: string,
	connectionId: string,
): Promise<{
	success: boolean;
	errorMessage?: string;
}> => {
	const { error } = await api.projects({ projectId }).toolkitBindings({ connectionId }).delete();

	if (error) {
		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to disable investigation tool',
		};
	}

	return { success: true };
};
