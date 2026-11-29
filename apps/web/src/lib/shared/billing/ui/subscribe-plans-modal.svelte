<script lang="ts">
	import type { BillingPlanName } from '~core/constants';
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { ModalLayout } from '~ui/lib/components';
	import PlanPicker from './plan-picker.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
		onSelectPlan: (plan: BillingPlanName) => void | Promise<void>;
		onClose: () => void;
	}

	let { usage, onSelectPlan }: Props = $props();
</script>

<ModalLayout>
	<PlanPicker
		currentPlan={usage.plan}
		pendingSchedule={Boolean(usage.stripeScheduleId)}
		usageExempt={usage.usageExempt}
		onSubscribe={onSelectPlan}
	/>
</ModalLayout>
