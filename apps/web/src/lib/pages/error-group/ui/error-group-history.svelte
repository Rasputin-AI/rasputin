<script lang="ts">
	import type { ErrorGroupDetailSchema } from '~core/data-types';
	import { buildErrorGroupTimeline, historyEmptyMessage } from '../lib/build-error-group-timeline';
	import ErrorGroupEpisodeCard from './error-group-episode-card.svelte';
	import ErrorGroupHistoryBeat from './error-group-history-beat.svelte';
	import ErrorGroupTimelineTerminus from './error-group-timeline-terminus.svelte';

	interface Props {
		group: ErrorGroupDetailSchema;
		liveEpisodeId?: string | null;
	}

	let { group, liveEpisodeId = null }: Props = $props();

	const entries = $derived(buildErrorGroupTimeline(group, liveEpisodeId));
	const emptyMessage = $derived(historyEmptyMessage(group, liveEpisodeId));
	const pastEntries = $derived(entries.filter((entry) => entry.type !== 'terminus'));
	const terminus = $derived(entries.find((entry) => entry.type === 'terminus') ?? null);
</script>

{#if pastEntries.length > 0}
	<section class="space-y-4">
		<h2 class="text-xl font-medium tracking-tight text-foreground-default">History</h2>

		{#if emptyMessage}
			<p class="text-sm text-foreground-lighter">{emptyMessage}</p>
		{:else}
			<div class="relative">
				<div class="pointer-events-none absolute top-2 bottom-2 left-2.5 w-px -translate-x-1/2 bg-border-default" aria-hidden="true"></div>

				{#each pastEntries as entry (entry.key)}
					{#if entry.type === 'episode'}
						<ErrorGroupEpisodeCard {entry} />
					{:else}
						<ErrorGroupHistoryBeat {entry} />
					{/if}
				{/each}

				{#if terminus}
					<ErrorGroupTimelineTerminus entry={terminus} />
				{/if}
			</div>
		{/if}
	</section>
{/if}