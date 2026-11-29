<script lang="ts">
	import {
		formatPlanDays,
		recordingsQuotaUsageLine,
		usagePeriodLabel,
		usagePeriodThis,
	} from '$lib/shared/billing';
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { PlayerPlaySvg } from '~ui/lib/assets';
	import UsageMeter from './usage-meter.svelte';
	import UsageSectionCard from './usage-section-card.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
	}

	let { usage }: Props = $props();

	const quota = $derived(usage.recordingQuota);
	const usedPercent = $derived(
		quota == null || quota <= 0 ? 0 : Math.min(100, (usage.recordingsCaptured / quota) * 100),
	);
	const exhausted = $derived(quota != null && usage.recordingsCaptured >= quota);
	const periodThis = $derived(usagePeriodThis(usage.entitled));
	const periodLabel = $derived(usagePeriodLabel(usage.entitled));
	const description = $derived(
		`Kept for ${formatPlanDays(usage.recordingRetentionDays)}. Capture counts against each ${periodLabel}.`,
	);
	const quotaLine = $derived(
		quota == null
			? null
			: recordingsQuotaUsageLine(usage.recordingsCaptured, quota, usage.entitled),
	);
</script>

<UsageSectionCard title="Recordings" {description}>
	{#snippet icon()}
		<PlayerPlaySvg class="size-5" />
	{/snippet}
	{#if exhausted}
		<p
			class="rounded-md border border-border-default bg-background-surface-100 px-3 py-2.5 text-sm text-foreground-default"
		>
			Recording quota for {periodThis} has been reached.
		</p>
	{/if}
	{#if quota == null}
		<p class="text-base font-medium tracking-tight tabular-nums text-foreground-default">
			{usage.recordingsCaptured} captured {periodThis}
		</p>
		<p class="text-sm text-foreground-light">No recording quota on this organization.</p>
	{:else if quotaLine}
		<p class="text-base font-medium tracking-tight tabular-nums text-foreground-default">
			{quotaLine}
		</p>
		<UsageMeter percent={usedPercent} />
	{/if}
</UsageSectionCard>