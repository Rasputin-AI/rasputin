<script lang="ts">
	import type { TimelineNode, TimelineNodeVariant } from '../lib/build-error-group-timeline';

	interface Props {
		node: TimelineNode;
	}

	let { node }: Props = $props();

	const variantClass: Record<TimelineNodeVariant, string> = {
		hollow: 'relative z-10 size-3.5 border-2 border-foreground-lighter bg-background-default',
		terminus: 'relative z-10 size-2 bg-foreground-lighter',
		running: 'relative z-10 size-3.5 animate-pulse bg-pill-info-fg',
		resolved: 'relative z-10 size-3.5 bg-pill-success-fg',
		failed: 'relative z-10 size-3.5 bg-pill-error-fg',
		open: 'relative z-10 size-3.5 bg-pill-error-fg',
		info: 'relative z-10 size-3.5 bg-pill-info-fg',
		neutral: 'relative z-10 size-3.5 bg-foreground-lighter',
	};
</script>

<span
	class="block shrink-0 rounded-full {variantClass[node.variant]} {node.pulse
		? 'ring-2 ring-pill-info-border'
		: ''}"
	aria-hidden="true"
></span>
