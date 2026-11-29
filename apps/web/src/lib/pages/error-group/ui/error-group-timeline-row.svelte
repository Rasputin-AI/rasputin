<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TimelineNode } from '../lib/build-error-group-timeline';
	import ErrorGroupTimelineNode from './error-group-timeline-node.svelte';

	interface Props {
		node: TimelineNode;
		children: Snippet;
	}

	let { node, children }: Props = $props();
</script>

<div class="relative flex gap-3 pb-4 last:pb-0">
	<div class="relative z-10 flex w-5 shrink-0 justify-center {node.variant === 'terminus' ? 'pt-1.5' : 'pt-0.5'}">
		<ErrorGroupTimelineNode {node} />
	</div>
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
</div>
