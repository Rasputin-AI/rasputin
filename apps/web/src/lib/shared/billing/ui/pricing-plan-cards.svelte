<script lang="ts">
	import type { BillingPlanName } from '~core/constants';
	import { CheckSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { planPickerButton } from '../lib/plan-picker-copy';
	import { pricingPlanCards } from '../lib/pricing-plan-card-copy';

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

	const cards = pricingPlanCards();

	let pendingPlan = $state<BillingPlanName | null>(null);

	const selectPlan = async (plan: BillingPlanName) => {
		if (pendingPlan !== null) return;

		pendingPlan = plan;
		try {
			await onSubscribe(plan);
		} finally {
			pendingPlan = null;
		}
	};
</script>

<div class="grid grid-cols-3 items-stretch gap-3 sm:grid-cols-1">
	{#each cards as plan (plan.name)}
		{@const action = planPickerButton(plan.name, currentPlan, pendingSchedule, usageExempt)}
		<article
			class="flex h-full min-w-0 flex-col rounded-md border border-border-default bg-background-surface-100 p-6 sm:p-5"
		>
			<div class="flex min-h-50 flex-col">
				<h2 class="text-xl font-medium tracking-tight text-foreground-default">{plan.title}</h2>
				<p class="mt-2 min-h-10 text-sm leading-body text-foreground-light">{plan.description}</p>
				<p class="mt-6 text-4xl font-medium tracking-tight tabular-nums text-foreground-default">
					${plan.priceUsd}<span class="ml-1.5 text-base font-normal text-foreground-light"
						>/ month</span
					>
				</p>
				{#if action.show}
					<div class="mt-6 min-h-9">
						<Button
							primary
							class="w-full"
							loading={pendingPlan === plan.name}
							disabled={action.disabled ||
								(pendingPlan !== null && pendingPlan !== plan.name)}
							onclick={() => void selectPlan(plan.name)}>{action.label}</Button
						>
					</div>
				{/if}
			</div>

			<div class="my-6 border-t border-border-default" role="presentation"></div>

			<ul class="flex flex-1 flex-col gap-3 text-sm leading-body text-foreground-default">
				{#each plan.features as feature (feature.text)}
					<li class="flex items-start gap-2.5">
						<CheckSvg class="mt-0.5 size-4 shrink-0 text-foreground-default" />
						<div class="min-w-0">
							<span>{feature.text}</span>
							{#if feature.subtext}
								<p class="mt-0.5 text-xs leading-snug text-foreground-light">{feature.subtext}</p>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</article>
	{/each}
</div>