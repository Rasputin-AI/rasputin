import { authClient } from '$lib/shared/auth';
import type { BillingPlanName } from '~core/constants';

export const subscribeOrganization = async (
	organizationId: string,
	returnPath: string,
	plan: BillingPlanName,
	cancelPath?: string,
	billing?: {
		stripeSubscriptionId?: string | null;
		scheduleAtPeriodEnd?: boolean;
	},
): Promise<{ errorMessage?: string }> => {
	const origin = window.location.origin;
	const returnUrl = `${origin}${returnPath}`;
	const cancelUrl = `${origin}${cancelPath ?? returnPath}`;

	const { data, error } = await authClient.subscription.upgrade({
		plan,
		customerType: 'organization',
		referenceId: organizationId,
		successUrl: returnUrl,
		cancelUrl,
		returnUrl,
		disableRedirect: true,
		...(billing?.stripeSubscriptionId ? { subscriptionId: billing.stripeSubscriptionId } : {}),
		...(billing?.scheduleAtPeriodEnd ? { scheduleAtPeriodEnd: true } : {}),
	});

	if (error) {
		return {
			errorMessage: error.message ?? 'Failed to start checkout',
		};
	}

	if (data && 'url' in data && typeof data.url === 'string') {
		window.location.assign(data.url);
		return {};
	}

	return { errorMessage: 'Failed to start checkout' };
};
