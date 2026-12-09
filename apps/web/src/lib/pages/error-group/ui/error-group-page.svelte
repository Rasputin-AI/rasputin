<script lang="ts">
	import { getErrorGroupListRemoval } from '$lib/pages/error-groups/lib/error-group-list-removal';
	import Investigation from '$lib/pages/investigation/ui/investigation.svelte';
	import { user } from '$lib/shared/stores';
	import { ROUTES, WEB_APP_PAGE_HEAD } from '~core/constants';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';
	import { createErrorGroupPage } from '../lib/create-error-group-page.svelte';
	import { latestErrorGroupEpisode } from '../lib/format-error-group-history';
	import ErrorGroupDetail from './error-group-detail.svelte';
	import ErrorGroupViewSwitch from './error-group-view-switch.svelte';

	interface Props {
		projectId: string;
		errorGroupId: string;
		environment: Environment;
		investigation: string | null;
	}

	let { projectId, errorGroupId, environment, investigation }: Props = $props();

	let loadedInvestigationId = $state<string>();
	let latestIdWhenOpened = $state<string>();

	const detail = createErrorGroupPage(
		() => ({ projectId, errorGroupId, environment }),
		() => $user?.organization?.id,
		getErrorGroupListRemoval(),
	);

	const group = $derived(detail.group);
	const latestId = $derived(group ? latestErrorGroupEpisode(group)?.investigation_id : undefined);
	const investigationId = $derived(investigation === null ? undefined : investigation || latestId);
	const investigationOpen = $derived(!!investigationId);

	const toggleInvestigationId = $derived(
		group
			? latestId && (latestId === latestIdWhenOpened ? loadedInvestigationId : latestId)
			: loadedInvestigationId,
	);

	const headTitle = $derived(
		group?.headline ??
			(investigationOpen ? 'Investigation' : detail.loading ? 'Loading error' : 'Error'),
	);

	const headDescription = $derived(
		investigationOpen
			? WEB_APP_PAGE_HEAD.investigation.description
			: group
				? WEB_APP_PAGE_HEAD.errorGroup.description
				: WEB_APP_PAGE_HEAD.errorGroupLoading.description,
	);

	$effect(() => {
		if (!investigationId) return;

		loadedInvestigationId = investigationId;
		latestIdWhenOpened = latestId;
	});
</script>

<Head title={headTitle} description={headDescription} />

<div class="flex min-h-0 min-w-0 flex-1">
	<ErrorGroupViewSwitch
		detailsHref={ROUTES.web.dashboard.projectErrorGroup(projectId, errorGroupId)}
		investigation={toggleInvestigationId
			? {
					id: toggleInvestigationId,
					href: ROUTES.web.dashboard.projectErrorGroupInvestigation(projectId, errorGroupId, toggleInvestigationId),
				}
			: undefined}
		{investigationOpen}
	/>

	<div class="mx-auto flex min-h-0 w-full min-w-0 max-w-5xl flex-1 flex-col overflow-hidden px-4">
		<div
			class="min-h-0 flex-1 overflow-y-auto overscroll-contain py-6 pr-1 sm:py-10"
			class:hidden={investigationOpen}
		>
			{#if detail.loading}
				<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
					<LoadingSpinnerSvg />
					<span>Loading error…</span>
				</div>
			{:else if detail.errorMessage}
				<p class="py-10 text-center text-sm text-error">{detail.errorMessage}</p>
			{:else if group}
				<ErrorGroupDetail
					{group}
					active={!investigationOpen}
					launching={detail.launching}
					resolveFeedback={detail.resolveFeedback}
					onLaunchInvestigation={detail.onLaunchInvestigation}
					onManualResolveSuccess={detail.onManualResolveSuccess}
					onPendingResolutionSuccess={detail.onPendingResolutionSuccess}
					onMarkAsNoiseSuccess={detail.onManualResolveSuccess}
				/>
			{/if}
		</div>

		{#if loadedInvestigationId}
			<div class={['min-h-0 flex-1 flex-col overflow-hidden', investigationOpen ? 'flex' : 'hidden']}>
				<Investigation
					{projectId}
					{errorGroupId}
					investigationId={loadedInvestigationId}
					active={investigationOpen}
				/>
			</div>
		{/if}
	</div>
</div>
