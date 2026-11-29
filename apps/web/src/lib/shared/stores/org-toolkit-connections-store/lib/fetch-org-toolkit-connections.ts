import { api } from '~api';
import type { OrganizationToolkitConnectionSummary } from '~core/data-types';

export const fetchOrgToolkitConnections = async (): Promise<{
	success: boolean;
	connections: OrganizationToolkitConnectionSummary[];
	errorMessage?: string;
}> => {
	const { data, error } = await api.organizations.toolkitConnections.get();

	if (error) {
		return {
			success: false,
			connections: [],
			errorMessage: error.value.message ?? 'Failed to load investigation tools',
		};
	}

	return {
		success: true,
		connections: data.payload.connections,
	};
};
