import { BILLING_PLANS, type BillingPlan } from '../constants';

export const billingPlanByName = (name: string | null | undefined): BillingPlan | null =>
	BILLING_PLANS.find((plan) => plan.name === name) ?? null;
