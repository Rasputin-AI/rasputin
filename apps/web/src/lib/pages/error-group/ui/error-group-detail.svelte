<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type {
		ErrorGroupDetailSchema,
		ErrorGroupPendingResolutionSchema,
		InvestigationActionResultSchema,
	} from '~core/data-types';
	import { hasErrorGroupPendingResolution, isNoiseErrorGroup, liveErrorGroupEpisode } from '../lib';
	import { createErrorGroupReplay } from '../lib/create-error-group-replay.svelte';
	import ErrorGroupBarChart from './error-group-bar-chart.svelte';
	import ErrorGroupHeader from './error-group-header.svelte';
	import ErrorGroupHistory from './error-group-history.svelte';
	import ErrorGroupLiveInvestigation from './error-group-live-investigation.svelte';
	import ErrorGroupPendingResolutionNotice from './error-group-pending-resolution-notice.svelte';
	import ErrorGroupReplay from './error-group-replay.svelte';
	import ErrorGroupStack from './error-group-stack.svelte';

	interface Props {
		group: ErrorGroupDetailSchema;
		active: boolean;
		launching: boolean;
		resolveFeedback: string | null;
		onLaunchInvestigation: () => void;
		onManualResolveSuccess: (input: { result: InvestigationActionResultSchema }) => void;
		onPendingResolutionSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
		onMarkAsNoiseSuccess: (input: { result: InvestigationActionResultSchema }) => void;
	}

	let {
		group,
		active,
		launching,
		resolveFeedback,
		onLaunchInvestigation,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
		onMarkAsNoiseSuccess,
	}: Props = $props();

	const isNoise = $derived(isNoiseErrorGroup(group));
	const liveEpisode = $derived(liveErrorGroupEpisode(group));
	const showPendingResolutionNotice = $derived(hasErrorGroupPendingResolution(group));
	const replay = createErrorGroupReplay(() => group);

	$effect(() => {
		if (!active) replay.close();
	});
</script>

<div class="flex min-w-0 flex-col gap-8 pt-6">
	{#if active}
		<ErrorGroupHeader
			{group}
			{launching}
			{onLaunchInvestigation}
			{onManualResolveSuccess}
			{onPendingResolutionSuccess}
			{onMarkAsNoiseSuccess}
			onViewExecutions={replay.runtimeState ? replay.show : undefined}
		/>
	{/if}

	{#if showPendingResolutionNotice}
		<ErrorGroupPendingResolutionNotice {group} />
	{:else if resolveFeedback}
		<p class="text-sm text-foreground-light">{resolveFeedback}</p>
	{/if}

	<ErrorGroupBarChart dailyCounts={group.daily_counts} />

	{#if liveEpisode}
		<ErrorGroupLiveInvestigation
			episode={liveEpisode}
			href={ROUTES.web.dashboard.projectErrorGroupInvestigation(group.project_id, group.id, liveEpisode.investigation_id)}
		/>
	{/if}

	<ErrorGroupStack errorGroupId={group.id} stack={group.stack} hasRuntimeReplay={!!replay.runtimeState} />

	{#if !isNoise}
		<ErrorGroupHistory {group} liveEpisodeId={liveEpisode?.investigation_id ?? null} />
	{/if}
</div>

{#if active && replay.open && replay.runtimeState && group.stack}
	<ErrorGroupReplay
		errorGroupId={group.id}
		occurrenceId={group.stack.occurrence_id}
		runtimeState={replay.runtimeState}
		onClose={replay.close}
	/>
{/if}
