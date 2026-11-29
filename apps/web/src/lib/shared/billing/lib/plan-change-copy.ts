import { type BillingPlanName, FREE_PLAN, PRO_PLAN, SCALE_PLAN } from '~core/constants';

export const planChangeNeedsConfirmation = (
	currentPlan: BillingPlanName | null | undefined,
	targetPlan: BillingPlanName,
): boolean => {
	if (targetPlan === FREE_PLAN.name) return true;
	return currentPlan === SCALE_PLAN.name && targetPlan === PRO_PLAN.name;
};
