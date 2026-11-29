import { api } from '~api';
import type { ProjectToolkitBindingSummary } from '~core/data-types';

export const fetchProjectToolkitBindings = async (
	projectId: string,
): Promise<{
	success: boolean;
	bindings: ProjectToolkitBindingSummary[];
	errorMessage?: string;
}> => {
	const { data, error } = await api.projects({ projectId }).toolkitBindings.get();

	if (error) {
		return {
			success: false,
			bindings: [],
			errorMessage: error.value.message ?? 'Failed to load investigation tools',
		};
	}

	return {
		success: true,
		bindings: data.payload.bindings,
	};
};
