<script lang="ts">
	import { page } from '$app/state';
	import { handleBillingBlock } from '$lib/shared/billing';
	import { selectedEnvironment, user } from '$lib/shared/stores';
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import type { ErrorGroupDetailSchema } from '~core/data-types';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import {
		canLaunchInvestigation,
		type FetchErrorGroupResponse,
		fetchErrorGroup,
		launchInvestigation,
	} from '../lib';
	import { ErrorGroupDetail } from '.';

	let loading = $state<boolean>(true);
	let launching = $state<boolean>(false);
	let errorGroup = $state<ErrorGroupDetailSchema | null>(null);
	let errorMessage = $state<string | null>(null);
	let resolveFeedback = $state<string | null>(null);

	const errorGroupId = $derived(page.params.errorGroupId);
	const environment = $derived($selectedEnvironment);
	const organizationId = $derived($user?.organization?.id);

	const applyFetchResult = (
		id: string,
		env: typeof environment,
		response: FetchErrorGroupResponse,
	) => {
		if (id !== errorGroupId || env !== environment) return;

		if (response.success && response.errorGroup) {
			errorGroup = response.errorGroup;
			errorMessage = null;
		} else {
			errorGroup = null;
			errorMessage = response.errorMessage ?? 'Failed to fetch error';
		}
	};

	const refreshErrorGroup = (id: string) => {
		const env = environment;
		void fetchErrorGroup(id, env).then((response) => applyFetchResult(id, env, response));
	};

	const onManualResolveSuccess = (input: { result: { message: string } }) => {
		if (!errorGroup) return;
		resolveFeedback = input.result.message;
		refreshErrorGroup(errorGroup.id);
	};

	const onPendingResolutionSuccess = () => {
		if (!errorGroup) return;
		resolveFeedback = null;
		refreshErrorGroup(errorGroup.id);
	};

	const onLaunchInvestigation = async () => {
		if (!errorGroup || launching || !canLaunchInvestigation(errorGroup)) return;

		const id = errorGroup.id;
		const env = environment;
		launching = true;
		resolveFeedback = null;

		const response = await launchInvestigation(id);
		if (response.success) {
			await fetchErrorGroup(id, env).then((result) => applyFetchResult(id, env, result));
		} else if (response.billingCode) {
			handleBillingBlock({
				code: response.billingCode,
				message: response.errorMessage,
				organizationId,
			});
		} else {
			toasts.error(response.errorMessage ?? 'Failed to launch investigation');
		}

		launching = false;
	};

	$effect(() => {
		const id = errorGroupId;
		const env = environment;

		if (!id) {
			errorGroup = null;
			errorMessage = 'Error ID is required';
			loading = false;
			return;
		}

		let cancelled = false;
		loading = true;
		errorMessage = null;
		resolveFeedback = null;

		void fetchErrorGroup(id, env)
			.then((response) => {
				if (cancelled) return;
				applyFetchResult(id, env, response);
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});

	const headTitle = $derived(errorGroup?.headline ?? (loading ? 'Loading error' : 'Error'));

	const headDescription = $derived(
		errorGroup
			? WEB_APP_PAGE_HEAD.errorGroup.description
			: WEB_APP_PAGE_HEAD.errorGroupLoading.description,
	);
</script>

<Head title={headTitle} description={headDescription} />

<div class="overflow-y-auto">
	<div class="mx-auto max-w-6xl px-8 py-12">
		{#if loading}
			<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				<span>Loading error…</span>
			</div>
		{:else if errorMessage}
			<p class="py-10 text-center text-sm text-error">{errorMessage}</p>
		{:else if errorGroup}
			<ErrorGroupDetail
				group={errorGroup}
				{launching}
				{resolveFeedback}
				{onLaunchInvestigation}
				{onManualResolveSuccess}
				{onPendingResolutionSuccess}
				onMarkAsNoiseSuccess={onManualResolveSuccess}
			/>
		{/if}
	</div>
</div>
