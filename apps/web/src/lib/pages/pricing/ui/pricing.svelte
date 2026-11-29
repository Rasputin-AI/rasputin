<script lang="ts">
	import { onMount } from 'svelte';
	import { LANDING_PAGE_NAVBAR_HEIGHT } from '$lib/pages/landing-page/lib';
	import { LandingPageFooter, LandingPageNavbar } from '$lib/pages/landing-page/ui';
	import {
		openConfirmPlanChange,
		PricingPlanCards,
		planChangeNeedsConfirmation,
		subscribeOrganization,
	} from '$lib/shared/billing';
	import { user } from '$lib/shared/stores';
	import { api } from '~api';
	import { type BillingPlanName, PRO_PLAN, ROUTES, SCALE_PLAN } from '~core/constants';
	import type { OrganizationBillingPlanSchema } from '~core/data-types';
	import { toasts } from '~ui/lib/toasts';

	let billingPlan = $state<OrganizationBillingPlanSchema | null>(null);
	const organizationId = $derived($user?.organization?.id);
	const currentPlan = $derived(billingPlan?.plan ?? null);

	const subscribe = async (plan: BillingPlanName) => {
		if (!$user) {
			window.location.assign(ROUTES.web.auth);
			return;
		}
		if (!organizationId) {
			toasts.error('Create an organization first.');
			return;
		}

		const run = async () => {
			const result = await subscribeOrganization(
				organizationId,
				ROUTES.web.pricing,
				plan,
				undefined,
				billingPlan?.entitled
					? {
							stripeSubscriptionId: billingPlan.stripeSubscriptionId,
							scheduleAtPeriodEnd: billingPlan.plan === SCALE_PLAN.name && plan === PRO_PLAN.name,
						}
					: undefined,
			);
			return result;
		};

		if (planChangeNeedsConfirmation(currentPlan, plan)) {
			openConfirmPlanChange({ targetPlan: plan, onConfirm: run });
			return;
		}

		const result = await run();
		if (result.errorMessage) toasts.error(result.errorMessage);
	};

	onMount(async () => {
		if ($user) {
			const { data, error } = await api.organizations.billingPlan.get();
			if (error) {
				toasts.error(error.value?.message ?? 'Failed to load plan');
			} else {
				billingPlan = data.payload;
			}
		}
	});
</script>

<div class="flex min-h-svh flex-col">
	<LandingPageNavbar />

	<section
		style="margin-top: {LANDING_PAGE_NAVBAR_HEIGHT}px"
		class="relative mb-16 flex flex-1 flex-col justify-center"
	>
		<div class="mx-auto w-full max-w-6xl px-8 py-16 sm:px-5">
			<header class="mb-10">
				<h1 class="text-3xl font-medium tracking-tight text-foreground-default">Pricing</h1>
			</header>

			<PricingPlanCards
				{currentPlan}
				pendingSchedule={Boolean(billingPlan?.stripeScheduleId)}
				usageExempt={Boolean(billingPlan?.usageExempt)}
				onSubscribe={subscribe}
			/>
		</div>
	</section>

	<LandingPageFooter class="border-t border-border-default" />
</div>
