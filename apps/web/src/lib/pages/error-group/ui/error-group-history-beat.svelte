<script lang="ts">
	import type { TimelineBeatEntry } from '../lib/build-error-group-timeline';
	import ErrorGroupTimelineRow from './error-group-timeline-row.svelte';

	interface Props {
		entry: TimelineBeatEntry;
	}

	let { entry }: Props = $props();
</script>

<ErrorGroupTimelineRow node={entry.node}>
	<p class="text-sm text-foreground-light">
		{#if entry.href}
			<a href={entry.href} class="hover:underline">{entry.label}</a>
		{:else}
			{entry.label}
		{/if}
		<span class="text-foreground-lighter">· {entry.when}</span>
	</p>
</ErrorGroupTimelineRow>
