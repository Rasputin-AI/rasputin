<script lang="ts">
	import { ArrowNarrowRightSvg } from '~ui/lib/assets';
	import type { TimelineEpisodeEntry } from '../lib/build-error-group-timeline';
	import ErrorGroupTimelineRow from './error-group-timeline-row.svelte';

	interface Props {
		entry: TimelineEpisodeEntry;
	}

	let { entry }: Props = $props();
</script>

<ErrorGroupTimelineRow node={entry.node}>
	<div class="flex items-center justify-between gap-3">
		<p class="min-w-0 text-sm text-foreground-light">
			{entry.label}
			<span class="text-foreground-lighter">· {entry.when}</span>
		</p>
		<a
			class="inline-flex shrink-0 items-center gap-1 text-sm text-foreground-default hover:opacity-90"
			href={entry.href}
		>
			View
			<ArrowNarrowRightSvg class="size-4" />
		</a>
	</div>
</ErrorGroupTimelineRow>
