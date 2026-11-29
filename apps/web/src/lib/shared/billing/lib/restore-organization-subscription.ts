import { authClient } from '$lib/shared/auth';

export const restoreOrganizationSubscription = async (
	organizationId: string,
	subscriptionId: string,
): Promise<{ errorMessage?: string }> => {
	const { error } = await authClient.subscription.restore({
		customerType: 'organization',
		referenceId: organizationId,
		subscriptionId,
	});

	if (error) {
		return { errorMessage: error.message ?? 'Failed to keep subscription' };
	}

	return {};
};
