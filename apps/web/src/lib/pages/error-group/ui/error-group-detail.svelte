<script lang="ts">
	import type {
		ErrorGroupDetailSchema,
		ErrorGroupPendingResolutionSchema,
		InvestigationActionResultSchema,
	} from '~core/data-types';
	import { hasErrorGroupPendingResolution, isNoiseErrorGroup, liveErrorGroupEpisode } from '../lib';
	import {
		ErrorGroupBarChart,
		ErrorGroupHeader,
		ErrorGroupHistory,
		ErrorGroupLiveInvestigation,
		ErrorGroupMetadata,
		ErrorGroupPendingResolutionNotice,
		ErrorGroupStack,
	} from '.';

	interface Props {
		group: ErrorGroupDetailSchema;
		launching: boolean;
		resolveFeedback: string | null;
		onLaunchInvestigation: () => void;
		onManualResolveSuccess: (input: { result: InvestigationActionResultSchema }) => void;
		onPendingResolutionSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
		onMarkAsNoiseSuccess: (input: { result: InvestigationActionResultSchema }) => void;
	}

	let {
		group,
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
</script>

<div class="grid grid-cols-[220px_minmax(0,1fr)] gap-12">
	<aside class="sticky top-8 self-start">
		<ErrorGroupMetadata {group} />
	</aside>
	<div class="flex min-w-0 flex-col gap-10">
		<ErrorGroupHeader
			{group}
			{launching}
			{onLaunchInvestigation}
			{onManualResolveSuccess}
			{onPendingResolutionSuccess}
			{onMarkAsNoiseSuccess}
		/>

		{#if showPendingResolutionNotice}
			<ErrorGroupPendingResolutionNotice {group} />
		{:else if resolveFeedback}
			<p class="text-sm text-foreground-light">{resolveFeedback}</p>
		{/if}

		<ErrorGroupBarChart dailyCounts={group.daily_counts} />

		{#if liveEpisode}
			<ErrorGroupLiveInvestigation episode={liveEpisode} />
		{/if}

		<ErrorGroupStack errorGroupId={group.id} stack={group.stack} />

		{#if !isNoise}
			<ErrorGroupHistory {group} liveEpisodeId={liveEpisode?.investigation_id ?? null} />
		{/if}
	</div>
</div>
