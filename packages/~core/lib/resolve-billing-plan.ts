import { type BillingPlan, FREE_PLAN, SCALE_PLAN } from '../constants';
import { billingPlanByName } from './billing-plan-by-name';
import { isEntitledSubscriptionStatus } from './is-entitled-subscription-status';

export const resolveBillingPlan = (input: {
	usageExempt: boolean;
	plan: string | null | undefined;
	subscriptionStatus: string | null | undefined;
}): { plan: BillingPlan; entitled: boolean } => {
	if (input.usageExempt) return { plan: SCALE_PLAN, entitled: true };

	const entitled = isEntitledSubscriptionStatus(input.subscriptionStatus);
	if (!entitled) return { plan: FREE_PLAN, entitled: false };

	return { plan: billingPlanByName(input.plan) ?? FREE_PLAN, entitled: true };
};
