<script lang="ts">
	import {
		cancelOrganizationSubscription,
		openConfirmPlanChange,
		openSubscribePlansModal,
		planChangeNeedsConfirmation,
		restoreOrganizationSubscription,
		subscribeOrganization,
	} from '$lib/shared/billing';
	import { organizationUsage, user } from '$lib/shared/stores';
	import { type BillingPlanName, FREE_PLAN, PRO_PLAN, ROUTES, SCALE_PLAN } from '~core/constants';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Wrapper } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { toasts } from '~ui/lib/toasts';
	import { openBillingPortal } from '../lib/open-billing-portal';
	import AddUsageModal from './add-usage-modal.svelte';
	import UsageBilling from './usage-billing.svelte';
	import UsageCredits from './usage-credits.svelte';
	import UsagePlan from './usage-plan.svelte';
	import UsageRecordings from './usage-recordings.svelte';
	import UsageStorage from './usage-storage.svelte';

	type BillingPending = 'portal' | 'keep' | 'changePlan';

	let billingPending = $state<BillingPending | null>(null);

	const organization = $derived($user?.organization);
	const usage = $derived($organizationUsage.data);
	const loading = $derived(
		$organizationUsage.loading && !usage && !$organizationUsage.errorMessage,
	);
	const errorMessage = $derived($organizationUsage.errorMessage);
	const returnPath = $derived(organization ? ROUTES.web.dashboard.orgUsage(organization.id) : '');

	const openAddCredits = () => {
		modals.show({ title: 'Add credits', component: AddUsageModal });
	};

	const changePlan = async (
		plan: typeof PRO_PLAN.name | typeof SCALE_PLAN.name,
		scheduleAtPeriodEnd: boolean,
	) => {
		if (!organization) return { errorMessage: 'Create an organization first.' };

		billingPending = 'changePlan';
		const result = await subscribeOrganization(organization.id, returnPath, plan, undefined, {
			stripeSubscriptionId: usage?.stripeSubscriptionId,
			scheduleAtPeriodEnd,
		});

		billingPending = null;
		return result;
	};

	const selectPlan = async (plan: BillingPlanName) => {
		if (!organization || !usage || plan === FREE_PLAN.name) return;

		const run = async () => {
			if (plan !== PRO_PLAN.name && plan !== SCALE_PLAN.name) {
				return { errorMessage: 'Invalid plan.' };
			}

			const scheduleAtPeriodEnd =
				usage.entitled && usage.plan === SCALE_PLAN.name && plan === PRO_PLAN.name;

			const result = await changePlan(plan, scheduleAtPeriodEnd);

			if (!result.errorMessage) modals.close();
			return result;
		};

		if (planChangeNeedsConfirmation(usage.plan, plan)) {
			openConfirmPlanChange({ targetPlan: plan, onConfirm: run });
			return;
		}

		const result = await run();
		if (result.errorMessage) toasts.error(result.errorMessage);
	};

	const openUpgradePlans = () => {
		if (!usage) return;

		openSubscribePlansModal({
			usage,
			onSelectPlan: selectPlan,
		});
	};

	const cancelPlan = async () => {
		if (!organization || !usage?.stripeSubscriptionId) {
			return { errorMessage: 'No subscription to cancel.' };
		}

		return cancelOrganizationSubscription(organization.id, returnPath, usage.stripeSubscriptionId);
	};

	const keepSubscription = async () => {
		if (!organization || !usage?.stripeSubscriptionId || billingPending) return;

		billingPending = 'keep';

		const result = await restoreOrganizationSubscription(
			organization.id,
			usage.stripeSubscriptionId,
		);

		if (result.errorMessage) toasts.error(result.errorMessage);
		else await organizationUsage.load();

		billingPending = null;
	};

	const openPortal = async () => {
		if (!organization || billingPending) return;
		billingPending = 'portal';
		const result = await openBillingPortal(organization.id, returnPath);
		if (result.errorMessage) toasts.error(result.errorMessage);
		billingPending = null;
	};
</script>

<Wrapper contained class="no-scrollbar flex h-full min-h-0 flex-col pt-12 pb-6">
	<div class="mx-auto flex w-full flex-col">
		{#if loading}
			<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				<span>Loading billing…</span>
			</div>
		{:else if errorMessage}
			<p class="py-10 text-center text-sm text-error">{errorMessage}</p>
		{:else if usage}
			<h1 class="pb-5 text-2xl font-medium tracking-tight text-foreground-default">
				Billing & Usage
			</h1>

			<div class="flex flex-col gap-6">
				<UsagePlan
					{usage}
					keepSubscriptionLoading={billingPending === 'keep'}
					onOpenUpgradePlans={openUpgradePlans}
					onDowngradeToPro={() =>
						openConfirmPlanChange({
							targetPlan: PRO_PLAN.name,
							onConfirm: () => changePlan(PRO_PLAN.name, true),
						})}
					onCancel={() =>
						openConfirmPlanChange({
							targetPlan: FREE_PLAN.name,
							onConfirm: cancelPlan,
						})}
					onKeepSubscription={() => void keepSubscription()}
				/>
				<UsageCredits {usage} onAddCredits={openAddCredits} />
				<UsageStorage {usage} />
				<UsageRecordings {usage} />
				<UsageBilling
					{usage}
					portalLoading={billingPending === 'portal'}
					onOpenPortal={openPortal}
				/>
			</div>
		{/if}
	</div>
</Wrapper>