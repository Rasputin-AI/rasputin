<script lang="ts">
	import { usagePeriodLabel, usagePeriodThis } from '$lib/shared/billing';
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { CoinsSvg, PlusSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { formatUsd } from '~utils/currency';
	import UsageMeter from './usage-meter.svelte';
	import UsageSectionCard from './usage-section-card.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
		onAddCredits: () => void;
	}

	let { usage, onAddCredits }: Props = $props();

	const showAddCredits = $derived(!usage.usageExempt && usage.entitled && usage.canManageBilling);
	const remainingUsd = $derived(Math.max(0, usage.remainingUsd));
	const creditTotalUsd = $derived(usage.includedUsd + usage.topupUsd);
	const usedPercent = $derived(
		creditTotalUsd <= 0 ? 0 : Math.min(100, (usage.spentUsd / creditTotalUsd) * 100),
	);
	const exhausted = $derived(!usage.usageExempt && remainingUsd <= 0);
	const modelUsd = $derived(usage.investigationUsd + usage.conversationUsd);
	const periodThis = $derived(usagePeriodThis(usage.entitled));
	const periodLabel = $derived(usagePeriodLabel(usage.entitled));
</script>

<UsageSectionCard
	title="Usage credits"
	description="Credits cover AI model usage at provider cost and sandbox costs."
	showHeaderAction={showAddCredits}
>
	{#snippet icon()}
		<CoinsSvg class="size-5" />
	{/snippet}
	{#snippet headerAction()}
		<Button sm primary onclick={onAddCredits}>
			{#snippet icon()}
				<PlusSvg />
			{/snippet}
			Add credits
		</Button>
	{/snippet}
	{#if usage.usageExempt}
		<p class="text-sm text-foreground-light">This organization is not billed for usage credits.</p>
	{:else}
		{#if exhausted}
			<p
				class="rounded-md border border-border-default bg-background-surface-100 px-3 py-2.5 text-sm text-foreground-default"
			>
				{#if usage.entitled}
					Your organization has used its usage credits for {periodThis}. Add credits to continue AI
					work.
				{:else}
					Included credits are used up until the next {periodLabel}. Upgrade to add credits.
				{/if}
			</p>
		{/if}
		<p class="text-base font-medium tracking-tight tabular-nums text-foreground-default">
			{formatUsd(remainingUsd)} remaining
		</p>
		<p class="text-sm text-foreground-light">
			{formatUsd(usage.includedAvailableUsd)} included · {formatUsd(usage.purchasedAvailableUsd)} purchased
		</p>
		<p class="text-sm text-foreground-light">
			{formatUsd(usage.spentUsd)} spent {periodThis} · models {formatUsd(modelUsd)} · sandboxes
			{formatUsd(usage.sandboxUsd)}
		</p>
		<UsageMeter percent={usedPercent} />
	{/if}
</UsageSectionCard>