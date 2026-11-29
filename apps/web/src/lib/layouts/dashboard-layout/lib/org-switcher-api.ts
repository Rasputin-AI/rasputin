import { authClient } from '$lib/shared/auth';
import { api } from '~api';

export type ListedOrganization = {
	id: string;
	name: string;
	logo?: string | null;
};

export const listUserOrganizations = async (): Promise<ListedOrganization[]> => {
	const { data, error } = await authClient.organization.list();
	if (error) throw new Error(error.message ?? 'Failed to load organizations');

	return [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name));
};

export const setActiveOrganization = async (organizationId: string): Promise<void> => {
	const { error } = await authClient.organization.setActive({ organizationId });
	if (error) throw new Error(error.message ?? 'Failed to switch organization');
};

export const completeActiveOrganizationOnboarding = async (): Promise<void> => {
	const { error } = await api.organizations.completeOnboarding.post();
	if (error) {
		throw new Error(error.value.message ?? 'Failed to finish organization setup');
	}
};
