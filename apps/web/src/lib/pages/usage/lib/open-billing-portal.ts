import { authClient } from '$lib/shared/auth';

export const openBillingPortal = async (
	organizationId: string,
	returnPath: string,
): Promise<{ errorMessage?: string }> => {
	const { data, error } = await authClient.subscription.billingPortal({
		customerType: 'organization',
		referenceId: organizationId,
		returnUrl: `${window.location.origin}${returnPath}`,
		disableRedirect: true,
	});

	if (error) {
		return {
			errorMessage: error.message ?? 'Failed to open billing',
		};
	}

	if (data && 'url' in data && typeof data.url === 'string') {
		window.location.assign(data.url);
		return {};
	}

	return { errorMessage: 'Failed to open billing' };
};
