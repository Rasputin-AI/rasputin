import type { BillingPlanName } from '../constants';

export type OrganizationBillingPlanSchema = {
	usageExempt: boolean;
	entitled: boolean;
	plan: BillingPlanName;
	stripeSubscriptionId: string | null;
	stripeScheduleId: string | null;
};
