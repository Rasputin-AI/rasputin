<script lang="ts">
	import type { TimelineTerminusEntry } from '../lib/build-error-group-timeline';
	import ErrorGroupTimelineRow from './error-group-timeline-row.svelte';

	interface Props {
		entry: TimelineTerminusEntry;
	}

	let { entry }: Props = $props();
</script>

<ErrorGroupTimelineRow node={entry.node}>
	<p class="text-sm text-foreground-lighter">
		{entry.label}
		<span>· {entry.when}</span>
	</p>
</ErrorGroupTimelineRow>
