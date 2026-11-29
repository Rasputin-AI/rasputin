import type { BillingPlanName } from '~core/constants';
import type { OrganizationUsageSchema } from '~core/data-types';
import { modals } from '~ui/lib/modals';
import SubscribePlansModal from '../ui/subscribe-plans-modal.svelte';

export const openSubscribePlansModal = (input: {
	usage: OrganizationUsageSchema;
	onSelectPlan: (plan: BillingPlanName) => void | Promise<void>;
}) => {
	modals.show({
		title: 'Choose a plan',
		className: 'max-w-5xl',
		component: SubscribePlansModal,
		componentProps: {
			usage: input.usage,
			onSelectPlan: input.onSelectPlan,
		},
	});
};
