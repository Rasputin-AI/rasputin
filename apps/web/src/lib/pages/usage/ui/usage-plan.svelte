<script lang="ts">
	import { FREE_PLAN, PRO_PLAN, ROUTES, SCALE_PLAN } from '~core/constants';
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { ArrowBackUpSvg, CancelSvg, LicenseSvg, RocketSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import {
		usagePlanCountdown,
		usagePlanName,
		usagePlanPriceUsd,
		usagePlanRenewal,
	} from '../lib/usage-plan-copy';
	import UsageSectionCard from './usage-section-card.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
		keepSubscriptionLoading?: boolean;
		onOpenUpgradePlans: () => void;
		onDowngradeToPro: () => void;
		onCancel: () => void;
		onKeepSubscription: () => void;
	}

	let {
		usage,
		keepSubscriptionLoading = false,
		onOpenUpgradePlans,
		onDowngradeToPro,
		onCancel,
		onKeepSubscription,
	}: Props = $props();

	const name = $derived(usagePlanName(usage));
	const priceUsd = $derived(usagePlanPriceUsd(usage));
	const renewal = $derived(usagePlanRenewal(usage));
	const countdown = $derived(usagePlanCountdown(usage));

	const showUpgradePlans = $derived(
		!usage.usageExempt && (usage.plan === FREE_PLAN.name || usage.plan === PRO_PLAN.name),
	);

	const showPlanHeaderAction = $derived(
		!usage.usageExempt && (showUpgradePlans || usage.plan === SCALE_PLAN.name),
	);

	const showDowngrade = $derived(
		!usage.usageExempt &&
			usage.plan === SCALE_PLAN.name &&
			usage.entitled &&
			!usage.stripeScheduleId,
	);

	const showCancel = $derived(
		!usage.usageExempt &&
			usage.entitled &&
			usage.canManageBilling &&
			Boolean(usage.stripeSubscriptionId) &&
			!usage.cancelAtPeriodEnd,
	);

	const showKeep = $derived(
		!usage.usageExempt &&
			usage.entitled &&
			usage.canManageBilling &&
			Boolean(usage.stripeSubscriptionId) &&
			usage.cancelAtPeriodEnd,
	);
</script>

<UsageSectionCard
	title="Plan"
	description="Your organization’s subscription and billing period."
	showHeaderAction={showPlanHeaderAction}
>
	{#snippet icon()}
		<LicenseSvg class="size-5" />
	{/snippet}
	{#snippet headerAction()}
		<div class="flex shrink-0 items-center gap-4">
			<a
				href={ROUTES.web.pricing}
				rel="noreferrer"
				target="_blank"
				class="text-sm text-foreground-light underline-offset-2 hover:text-foreground-default hover:underline"
			>
				Compare plans
			</a>
			{#if showUpgradePlans}
				<Button sm primary onclick={onOpenUpgradePlans}>
					{#snippet icon()}
						<RocketSvg />
					{/snippet}
					Upgrade
				</Button>
			{/if}
		</div>
	{/snippet}
	<p class="text-base font-medium text-foreground-default">{name}</p>
	{#if usage.usageExempt}
		<p class="text-sm text-foreground-light">This organization is not billed.</p>
	{:else}
		{#if priceUsd !== null}
			<p class="text-sm text-foreground-light">${priceUsd} / month</p>
		{/if}
		{#if renewal}
			<p class="text-sm text-foreground-light">
				{renewal} {#if countdown}({countdown}){/if}
			</p>
		{/if}
		{#if showDowngrade || showCancel || showKeep}
			<div class="flex flex-wrap gap-2">
				{#if showDowngrade}
					<Button sm onclick={onDowngradeToPro}>Change to Pro</Button>
				{/if}
				{#if showCancel}
					<Button sm onclick={onCancel}>
						{#snippet icon()}
							<CancelSvg />
						{/snippet}
						Cancel subscription
					</Button>
				{/if}
				{#if showKeep}
					<Button sm primary loading={keepSubscriptionLoading} onclick={onKeepSubscription}>
						{#snippet icon()}
							<ArrowBackUpSvg />
						{/snippet}
						Keep subscription
					</Button>
				{/if}
			</div>
		{/if}
	{/if}
</UsageSectionCard>