<script lang="ts">
	import type { createDrawerResize } from '../lib/create-drawer-resize.svelte';

	let {
		resize,
		side,
		label,
	}: {
		resize: ReturnType<typeof createDrawerResize>;
		side: 'left' | 'right';
		label: string;
	} = $props();
</script>

<!-- A focusable separator is an interactive window splitter; Svelte treats separators as static. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	role="separator"
	tabindex="0"
	aria-label={'Resize ' + label}
	aria-orientation="vertical"
	aria-valuemin={resize.minimum}
	aria-valuemax={resize.maximum}
	aria-valuenow={resize.currentWidth}
	class={[
		'absolute inset-y-0 z-20 w-1.5 cursor-ew-resize touch-none select-none transition-colors hover:bg-border-strong focus-visible:bg-border-strong focus-visible:outline-none',
		side === 'right' ? 'left-0' : 'right-0',
		resize.dragging && 'bg-border-strong',
	]}
	onpointerdown={resize.start}
	onpointermove={resize.move}
	onpointerup={resize.end}
	onpointercancel={resize.end}
	onlostpointercapture={resize.end}
	onkeydown={resize.keydown}
></div>
