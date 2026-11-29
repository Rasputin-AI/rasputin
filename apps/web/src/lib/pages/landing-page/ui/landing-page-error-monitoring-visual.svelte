<script lang="ts">
	import { attachErrorMotion } from '../lib/landing-page-error-monitoring-motion';
	import {
		placeErrorLabel,
		planErrorScene,
		surgeStrength,
	} from '../lib/landing-page-error-monitoring-path';
	import LandingPageFeatureVisualStage from './landing-page-feature-visual-stage.svelte';

	// Desktop card size, so the server-rendered frame matches the common layout before measuring.
	let width = $state(532);
	let height = $state(352);
	let leading = $state(-1);
	let blips = $state.raw<{ id: string; x: number; y: number; opacity: number; label?: string }[]>(
		[],
	);

	const motion = attachErrorMotion((view) => {
		leading = view.leading;
		blips = view.blips;
	});

	const path = $derived(planErrorScene(width, height));

	const litCells = $derived(
		path.cells.flatMap((cell) => {
			const strength = surgeStrength(cell.dist, leading);
			return strength > 0.04 ? [{ ...cell, strength }] : [];
		}),
	);
</script>

{#snippet blip(x: number, y: number, opacity: number)}
	<span
		class="absolute grid size-3.5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[3px] border border-border-brand bg-background-surface-100"
		style:left="{x}px"
		style:top="{y}px"
		style:opacity
	>
		<span class="size-1 rounded-[1px] bg-border-brand"></span>
	</span>
{/snippet}

<LandingPageFeatureVisualStage {motion}>
	<div class="absolute inset-0" bind:clientWidth={width} bind:clientHeight={height}>
		{#each litCells as cell (`${cell.left}:${cell.top}`)}
			<span
				class="absolute"
				style:left="{cell.left}px"
				style:top="{cell.top}px"
				style:width="{cell.size}px"
				style:height="{cell.size}px"
				style:opacity={cell.strength}
				style:background="color-mix(in srgb, var(--color-border-brand) 8%, transparent)"
				style:box-shadow="inset 0 0 0 1px color-mix(in srgb, var(--color-border-brand) 72%, transparent)"
			></span>
		{/each}

		<svg class="absolute inset-0 size-full overflow-visible">
			{#each path.arcs as arc (arc.radius)}
				<path
					d={arc.d}
					fill="none"
					stroke="var(--color-foreground-muted)"
					stroke-width="1"
					opacity="0.28"
				/>
			{/each}
		</svg>

		{#each blips as item (item.id)}
			{@render blip(item.x, item.y, item.opacity)}
			{#if item.label}
				{@const box = placeErrorLabel(item.x, item.y, width, height)}
				<div
					class={[
						'absolute',
						box.from === 'side' && '-translate-y-1/2',
						box.from === 'above' && '-translate-y-full',
						box.align === 'center' && 'text-center',
						box.align === 'right' && 'text-right',
					]}
					style:left="{box.left}px"
					style:top="{box.top}px"
					style:width="{box.width}px"
					style:opacity={item.opacity}
				>
					<p class="text-[12px] leading-4 text-pretty text-foreground-default">{item.label}</p>
				</div>
			{/if}
		{/each}
	</div>
</LandingPageFeatureVisualStage>
