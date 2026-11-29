import { authClient } from '$lib/shared/auth';

export const cancelOrganizationSubscription = async (
	organizationId: string,
	returnPath: string,
	subscriptionId: string,
): Promise<{ errorMessage?: string }> => {
	const { data, error } = await authClient.subscription.cancel({
		customerType: 'organization',
		referenceId: organizationId,
		subscriptionId,
		returnUrl: `${window.location.origin}${returnPath}`,
		disableRedirect: true,
	});

	if (error) {
		return { errorMessage: error.message ?? 'Failed to cancel subscription' };
	}

	if (data && 'url' in data && typeof data.url === 'string') {
		window.location.assign(data.url);
		return {};
	}

	return { errorMessage: 'Failed to cancel subscription' };
};
