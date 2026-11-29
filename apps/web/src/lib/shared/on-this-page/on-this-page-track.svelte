<script lang="ts">
	interface Props {
		trackHeight: number;
		trackPath: string;
		trackTop: number;
		trackBottom: number;
	}

	let { trackHeight, trackPath, trackTop, trackBottom }: Props = $props();
</script>

<div
	class="pointer-events-none absolute inset-s-0 top-0 h-(--track-height) w-[40.5px] origin-center"
	style:--track-height="{trackHeight}px"
>
	<svg viewBox="0 0 40.5 {trackHeight}" class="absolute h-full w-[40.5px] text-border-default">
		<path d={trackPath} fill="none" stroke="currentColor" stroke-width="1" />
	</svg>
	<svg
		viewBox="0 0 40.5 {trackHeight}"
		class="absolute h-full w-[40.5px] text-foreground-default transition-[clip-path] duration-450 ease-in-out [clip-path:polygon(0_var(--track-top),100%_var(--track-top),100%_var(--track-bottom),0_var(--track-bottom))]"
		style:--track-top="{trackTop}px"
		style:--track-bottom="{trackBottom}px"
	>
		<path d={trackPath} fill="none" stroke="currentColor" stroke-width="1" />
	</svg>
</div>
