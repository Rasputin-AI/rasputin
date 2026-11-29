<script lang="ts">
	import { formatGib, usagePeriodThis } from '$lib/shared/billing';
	import { organizationUsage } from '$lib/shared/stores';
	import { STORAGE_OVERAGE_USD_PER_GB_MONTH } from '~core/constants';
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { DatabaseSvg, DeviceFloppySvg } from '~ui/lib/assets';
	import { Button, Checkbox, NumberInput } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { formatUsd } from '~utils/currency';
	import { storagePausedAfterSpendLimit } from '../lib/storage-paused-after-spend-limit';
	import { updateSpendLimit } from '../lib/update-spend-limit';
	import UsageMeter from './usage-meter.svelte';
	import UsageSectionCard from './usage-section-card.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
	}

	let { usage }: Props = $props();

	let capOverage = $derived(usage.storageSpendLimitUsd != null);
	let spendLimitUsd = $derived(usage.storageSpendLimitUsd ?? 0);
	let saving = $state(false);

	const usedPercent = $derived(
		usage.storageIncludedBytes <= 0
			? 0
			: Math.min(100, (usage.storageUsedBytes / usage.storageIncludedBytes) * 100),
	);

	const nearCap = $derived(!usage.storagePaused && usedPercent >= 80);
	const showSpendLimit = $derived(!usage.usageExempt && usage.entitled && usage.canManageBilling);

	const dirty = $derived(
		capOverage !== (usage.storageSpendLimitUsd != null) ||
			(capOverage && spendLimitUsd !== (usage.storageSpendLimitUsd ?? 0)),
	);

	const periodThis = $derived(usagePeriodThis(usage.entitled));

	const description = $derived(
		`Pooled across every project. Included storage is ${formatGib(usage.storageIncludedBytes)}.`,
	);

	const save = async () => {
		if (saving || !dirty) return;
		const nextLimit = capOverage ? spendLimitUsd : null;

		saving = true;
		try {
			const result = await updateSpendLimit(nextLimit);

			if (result.errorMessage) {
				toasts.error(result.errorMessage);
				return;
			}

			if (result.spendLimitUsd === undefined) return;

			organizationUsage.patch({
				storageSpendLimitUsd: result.spendLimitUsd,
				storagePaused: storagePausedAfterSpendLimit(usage, result.spendLimitUsd),
			});
		} finally {
			saving = false;
		}
	};
</script>

<UsageSectionCard title="Metrics storage" {description}>
	{#snippet icon()}
		<DatabaseSvg class="size-5" />
	{/snippet}
	{#if usage.storagePaused}
		<p
			class="rounded-md border border-border-default bg-background-surface-100 px-3 py-2.5 text-sm text-foreground-default"
		>
			New metrics are paused. Usage is at or above your storage cap. Delete old data, raise the
			overage spend limit, or upgrade.
		</p>
	{:else if nearCap}
		<p class="text-sm text-foreground-light">
			You are using {Math.round(usedPercent)}% of included storage.
		</p>
	{/if}
	<p class="text-base font-medium tracking-tight tabular-nums text-foreground-default">
		{formatGib(usage.storageUsedBytes)} of {formatGib(usage.storageIncludedBytes)} included
	</p>
	{#if usage.entitled && !usage.usageExempt}
		<p class="text-sm text-foreground-light">
			Estimated overage {periodThis}: {formatUsd(usage.storageEstimatedOverageUsd)} at ${STORAGE_OVERAGE_USD_PER_GB_MONTH}/GB-month.
		</p>
	{:else if !usage.usageExempt}
		<p class="text-sm text-foreground-light">
			Overage is not available on Free. New metrics pause at {formatGib(usage.storageIncludedBytes)}.
		</p>
	{/if}
	<UsageMeter percent={usedPercent} />
	{#if showSpendLimit}
		<div class="border-t border-border-default pt-4">
			<Checkbox bind:checked={capOverage} label="Cap overage spend" disabled={saving} />
			{#if capOverage}
				<div class="mt-3 max-w-48">
					<NumberInput
						sm
						label="Spend limit (USD)"
						min={0}
						bind:value={spendLimitUsd}
						disabled={saving}
					/>
				</div>
			{:else}
				<p class="mt-2 text-sm text-foreground-light">No overage cap. Storage is uncapped.</p>
			{/if}
			<div class="mt-3">
				<Button sm loading={saving} disabled={!dirty} onclick={() => void save()}>
					{#snippet icon()}
						<DeviceFloppySvg />
					{/snippet}
					Save
				</Button>
			</div>
		</div>
	{/if}
</UsageSectionCard>
