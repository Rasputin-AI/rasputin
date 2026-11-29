<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		clampReplaySidePanelWidth,
		loadReplaySidePanelWidth,
		saveReplaySidePanelWidth,
		startReplaySidePanelResize,
	} from '../lib/runtime-replay-side-width';

	interface Props {
		children: Snippet;
		side: Snippet;
	}

	let { children, side }: Props = $props();

	let splitEl = $state<HTMLElement | undefined>(undefined);
	let sideWidth = $state(loadReplaySidePanelWidth());

	const attachSplit = (element: HTMLElement) => {
		splitEl = element;
		sideWidth = clampReplaySidePanelWidth(sideWidth, element.clientWidth);
		return () => {
			if (splitEl === element) splitEl = undefined;
		};
	};

	const onPointerDown = (event: PointerEvent) => {
		if (!splitEl || event.button !== 0) return;
		if (window.matchMedia('(width < 64rem)').matches) return;
		startReplaySidePanelResize({
			event,
			container: splitEl,
			currentWidth: sideWidth,
			onMove: (width) => (sideWidth = width),
			onCommit: (width) => {
				sideWidth = width;
				saveReplaySidePanelWidth(width);
			},
		});
	};

	const onWindowResize = () => {
		if (!splitEl) return;
		sideWidth = clampReplaySidePanelWidth(sideWidth, splitEl.clientWidth);
	};
</script>

<svelte:window onresize={onWindowResize} />

<div {@attach attachSplit} class="flex h-full min-h-0 min-w-0 flex-row lg:flex-col">
	<div class="relative min-h-0 min-w-0 flex-1 overflow-hidden">
		{@render children()}
	</div>
	<div
		role="separator"
		aria-orientation="vertical"
		aria-label="Resize side panel"
		aria-valuenow={Math.round(sideWidth)}
		class="relative z-1 w-px shrink-0 cursor-col-resize bg-border-default hover:bg-border-strong touch-none lg:hidden"
		onpointerdown={onPointerDown}
	>
		<span class="absolute inset-y-0 -left-1.5 w-2"></span>
	</div>
	<div
		class="min-h-0 h-full w-(--replay-side-width) flex-none overflow-hidden border-l border-border-default lg:h-auto lg:w-full lg:flex-1 lg:border-t lg:border-l-0"
		style:--replay-side-width="{sideWidth}px"
	>
		{@render side()}
	</div>
</div>
