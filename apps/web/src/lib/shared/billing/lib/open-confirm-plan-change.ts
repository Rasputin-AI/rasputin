import { type BillingPlanName, FREE_PLAN } from '~core/constants';
import { billingPlanByName } from '~core/lib/billing-plan-by-name';
import { modals } from '~ui/lib/modals';
import ConfirmPlanChangeModal from '../ui/confirm-plan-change-modal.svelte';

const planChangeTitle = (targetPlan: BillingPlanName): string => {
	if (targetPlan === FREE_PLAN.name) return 'Cancel subscription?';
	const plan = billingPlanByName(targetPlan);
	return plan ? `Change to ${plan.displayName}?` : 'Change plan?';
};

export const openConfirmPlanChange = (input: {
	targetPlan: BillingPlanName;
	onConfirm: () => Promise<{ errorMessage?: string }>;
}) => {
	modals.show({
		title: planChangeTitle(input.targetPlan),
		component: ConfirmPlanChangeModal,
		componentProps: {
			targetPlan: input.targetPlan,
			onConfirm: input.onConfirm,
		},
	});
};
