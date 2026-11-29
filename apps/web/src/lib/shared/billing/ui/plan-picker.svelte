<script lang="ts">
	import type { BillingPlanName } from '~core/constants';
	import PricingPlanCards from './pricing-plan-cards.svelte';

	interface Props {
		currentPlan?: BillingPlanName | null;
		pendingSchedule?: boolean;
		usageExempt?: boolean;
		onSubscribe: (plan: BillingPlanName) => void | Promise<void>;
	}

	let {
		currentPlan = null,
		pendingSchedule = false,
		usageExempt = false,
		onSubscribe,
	}: Props = $props();
</script>

<PricingPlanCards {currentPlan} {pendingSchedule} {usageExempt} {onSubscribe} />
