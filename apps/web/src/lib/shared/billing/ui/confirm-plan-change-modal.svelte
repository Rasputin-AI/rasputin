<script lang="ts">
	import { type BillingPlanName, FREE_PLAN } from '~core/constants';
	import { billingPlanByName } from '~core/lib/billing-plan-by-name';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { formatGib } from '../lib/format-gib';
	import { formatPlanDays } from '../lib/format-plan-days';

	interface Props {
		targetPlan: BillingPlanName;
		onConfirm: () => Promise<{ errorMessage?: string }>;
		onClose: () => void;
	}

	let { targetPlan, onConfirm, onClose }: Props = $props();

	let busy = $state(false);

	const plan = $derived(billingPlanByName(targetPlan));
	const destructive = $derived(targetPlan === FREE_PLAN.name);

	const confirmLabel = $derived.by(() => {
		if (targetPlan === FREE_PLAN.name) return 'Cancel subscription';
		return plan ? `Change to ${plan.displayName}` : 'Confirm';
	});

	const lines = $derived.by(() => {
		if (!plan) return [];

		const storageCap =
			plan.name === FREE_PLAN.name
				? formatGib(plan.includedMetricsBytes)
				: `${formatGib(plan.includedMetricsBytes)} plus any overage you allow`;

		return [
			`Minute-level metrics older than ${formatPlanDays(plan.metricsMinuteRetentionDays)} will be permanently deleted.`,
			`Daily metrics older than ${formatPlanDays(plan.metricsDailyRetentionDays)} will be permanently deleted.`,
			`Recordings older than ${formatPlanDays(plan.recordingRetentionDays)} will be permanently deleted.`,
			`New metrics pause if storage is above ${storageCap}.`,
			`Recording allowance becomes ${plan.recordingQuotaPerPeriod} per period.`,
		];
	});

	const handleConfirm = async () => {
		if (busy) return;
		busy = true;
		try {
			const result = await onConfirm();

			if (result.errorMessage) {
				toasts.error(result.errorMessage);
				return;
			}

			onClose();
		} finally {
			busy = false;
		}
	};
</script>

<ModalLayout>
	<p class="text-sm text-foreground-light">
		This change takes effect at the end of the current billing period.
	</p>

	<ul class="mt-3 flex flex-col gap-2 text-sm leading-body text-foreground-light">
		{#each lines as line (line)}
			<li class="flex gap-2">
				<span class="mt-1.5 size-1 shrink-0 rounded-full bg-foreground-light"></span>
				<span>{line}</span>
			</li>
		{/each}
	</ul>

	<p class="mt-3 text-sm text-foreground-default">Upgrades cannot restore deleted data.</p>

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button type="button" onclick={onClose}>Keep current plan</Button>
			<Button
				type="button"
				primary={!destructive}
				{destructive}
				loading={busy}
				onclick={() => void handleConfirm()}
			>
				{confirmLabel}
			</Button>
		</div>
	{/snippet}
</ModalLayout>
