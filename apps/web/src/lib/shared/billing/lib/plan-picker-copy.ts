import { type BillingPlanName, FREE_PLAN, SCALE_PLAN } from '~core/constants';

export const planPickerButton = (
	planName: BillingPlanName,
	currentPlan: BillingPlanName | null | undefined,
	pendingSchedule = false,
	usageExempt = false,
): { label: string; show: boolean; disabled: boolean } => {
	if (usageExempt) {
		return {
			label: planName === SCALE_PLAN.name ? 'Current plan' : 'Not billed',
			show: true,
			disabled: true,
		};
	}

	if (!currentPlan) {
		return {
			label: planName === FREE_PLAN.name ? 'Get started' : 'Subscribe',
			show: true,
			disabled: false,
		};
	}

	if (currentPlan === planName) return { label: 'Current plan', show: true, disabled: true };

	if (planName === FREE_PLAN.name) return { label: 'Included', show: false, disabled: true };

	if (currentPlan === FREE_PLAN.name) return { label: 'Upgrade', show: true, disabled: false };

	if (planName === SCALE_PLAN.name) {
		return { label: 'Upgrade', show: true, disabled: pendingSchedule };
	}

	return { label: 'Downgrade', show: true, disabled: pendingSchedule };
};
