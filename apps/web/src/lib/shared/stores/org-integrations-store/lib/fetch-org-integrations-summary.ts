import { api } from '~api';
import type { OrgIntegrationsSummary } from '~core/data-types';

export const fetchOrgIntegrationsSummary = async (): Promise<{
	success: boolean;
	summary: OrgIntegrationsSummary | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.organizations.integrationsSummary.get();

	if (error) {
		return {
			success: false,
			summary: null,
			errorMessage: error.value.message ?? 'Failed to fetch integrations summary',
		};
	}

	return {
		success: true,
		summary: data.payload,
	};
};
