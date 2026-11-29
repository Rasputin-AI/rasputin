<script lang="ts">
	import {
		METRICS_BASE_AVERAGES,
		METRICS_ROUTE,
		METRICS_STAGE_NAMES,
		type MetricsAverages,
	} from '../lib/landing-page-main-features';
	import { attachMetricsPathMotion } from '../lib/landing-page-runtime-metrics-motion';
	import { planMetricsPath, RESERVE_CELLS } from '../lib/landing-page-runtime-metrics-path';
	import LandingPageFeatureVisualStage from './landing-page-feature-visual-stage.svelte';

	const QUIET_STAGES = ['priceCart', 'chargePayment'] as const;

	// Desktop card size, so the server-rendered frame matches the common layout before measuring.
	let width = $state(532);
	let height = $state(352);
	let averages = $state<MetricsAverages>({ ...METRICS_BASE_AVERAGES });
	let busy = $state(true);

	const motion = attachMetricsPathMotion({
		onAverages: (next) => {
			averages = next;
		},
		onReserveBusy: (next) => {
			busy = next;
		},
	});

	const path = $derived(planMetricsPath(width, height));
	const reserve = $derived(path.points.reserveStock);
	const entry = $derived(path.points.entry);
	const line = $derived(
		path.segments
			.map((points) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '))
			.join(' '),
	);
</script>

<LandingPageFeatureVisualStage {motion}>
	<div class="absolute inset-0" bind:clientWidth={width} bind:clientHeight={height}>
		{#each RESERVE_CELLS as cell, index (index)}
			<span
				class="absolute"
				style:left="{reserve.x + cell.left}px"
				style:top="{reserve.y + cell.top}px"
				style:width="{cell.size}px"
				style:height="{cell.size}px"
				style:background="color-mix(in srgb, var(--color-border-brand) {cell.strength}%, transparent)"
			></span>
		{/each}

		<svg class="absolute inset-0 size-full overflow-visible">
			<path d={line} fill="none" stroke="var(--color-border-strong)" stroke-width="1" />
		</svg>

		<span
			class="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground-lighter"
			style:left="{entry.x}px"
			style:top="{entry.y}px"
		></span>
		<span
			class="absolute font-mono text-[11px] leading-4 whitespace-nowrap text-foreground-lighter"
			style:left="{entry.x - 3}px"
			style:top="{entry.y + 7}px"
		>
			{METRICS_ROUTE}
		</span>

		{#each QUIET_STAGES as id (id)}
			{@const at = path.points[id]}
			<span
				class="absolute grid size-3.5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[3px] border border-border-stronger bg-background-surface-100"
				style:left="{at.x}px"
				style:top="{at.y}px"
			>
				<span class="size-1 rounded-[1px] bg-foreground-lighter"></span>
			</span>
			<span
				class="absolute -translate-x-1/2 -translate-y-full text-center text-[11px] leading-4 whitespace-nowrap text-foreground-lighter"
				style:left="{at.x}px"
				style:top="{at.y - 12}px"
			>
				<span class="block font-mono">{METRICS_STAGE_NAMES[id]}</span>
				<span class="block tabular-nums">{averages[id]} ms</span>
			</span>
		{/each}

		<span
			class="absolute grid size-4.5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[4px] border border-border-brand bg-background-surface-100 transition-shadow duration-150"
			style:left="{reserve.x}px"
			style:top="{reserve.y}px"
			style:box-shadow={busy
				? '0 0 0 4px color-mix(in srgb, var(--color-border-brand) 24%, transparent)'
				: 'none'}
		>
			<span class="size-1.5 rounded-[1.5px] bg-border-brand"></span>
		</span>
		<span
			class="absolute -translate-x-full -translate-y-1/2 text-right whitespace-nowrap"
			style:left="{reserve.x - 18}px"
			style:top="{reserve.y}px"
		>
			<span class="block font-mono text-[12px] leading-4 text-foreground-default">
				{METRICS_STAGE_NAMES.reserveStock}
			</span>
			<span class="mt-0.5 block text-[13px] leading-4 tabular-nums">
				<span class="font-medium text-foreground-default">{averages.reserveStock} ms</span>
				<span class="text-foreground-light">avg</span>
			</span>
		</span>
	</div>
</LandingPageFeatureVisualStage>
