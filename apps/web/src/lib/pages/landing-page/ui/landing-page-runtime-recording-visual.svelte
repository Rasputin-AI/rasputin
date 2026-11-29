<script lang="ts">
	import { RECORDING_CALLS, RECORDING_CAPTURES } from '../lib/landing-page-main-features';
	import { attachRecordingMotion } from '../lib/landing-page-runtime-recording-motion';
	import { planRecordingPath } from '../lib/landing-page-runtime-recording-path';
	import LandingPageFeatureVisualStage from './landing-page-feature-visual-stage.svelte';

	// Desktop card size, so the server-rendered frame matches the common layout before measuring.
	let width = $state(532);
	let height = $state(352);
	let progress = $state(-1);
	let arriving = $state(false);
	let sku = $state<string>(RECORDING_CAPTURES[0].sku);
	let holdId = $state<string>(RECORDING_CAPTURES[0].holdId);

	const motion = attachRecordingMotion((view) => {
		progress = view.progress;
		arriving = view.arriving;
		sku = view.sku;
		holdId = view.holdId;
	});

	const path = $derived(planRecordingPath(width, height));
	const spine = $derived(
		`M${path.spine[0].x} ${path.spine[0].y} L${path.spine[1].x} ${path.spine[1].y}`,
	);
	const link = $derived(
		`M${path.capture[0].x} ${path.capture[0].y} L${path.capture[1].x} ${path.capture[1].y}`,
	);
	const packet = $derived(
		progress < 0
			? undefined
			: {
					x: path.capture[0].x + (path.capture[1].x - path.capture[0].x) * progress,
					y: path.capture[0].y + (path.capture[1].y - path.capture[0].y) * progress,
				},
	);
</script>

<LandingPageFeatureVisualStage {motion}>
	<div class="absolute inset-0" bind:clientWidth={width} bind:clientHeight={height}>
		<svg class="absolute inset-0 size-full overflow-visible">
			<path d={spine} fill="none" stroke="var(--color-border-strong)" stroke-width="1" />
			<path d={link} fill="none" stroke="var(--color-border-default)" stroke-width="1" />
		</svg>

		{#each RECORDING_CALLS as call (call.id)}
			{@const at = path.calls[call.id]}
			{@const hot = call.id === 'reserveStock'}
			{@const labelTop = path.compact ? at.y - (hot ? 32 : 16) : at.y}
			<span
				class={[
					'absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center border bg-background-surface-100',
					hot
						? 'size-[18px] rounded-[4px] border-border-brand'
						: 'size-3.5 rounded-[3px] border-border-stronger',
				]}
				style:left="{at.x}px"
				style:top="{at.y}px"
			>
				<span
					class={hot
						? 'size-1.5 rounded-[1.5px] bg-border-brand'
						: 'size-1 rounded-[1px] bg-foreground-lighter'}
				></span>
			</span>
			<span
				class={[
					'absolute font-mono whitespace-nowrap',
					path.compact
						? '-translate-x-1/2 -translate-y-full text-center text-[11px] leading-3'
						: '-translate-x-full -translate-y-1/2 text-right text-[12px] leading-4',
					hot ? 'text-foreground-default' : 'text-foreground-light',
				]}
				style:left="{path.compact ? at.x : at.x - 14}px"
				style:top="{labelTop}px"
			>
				{call.name}
			</span>
		{/each}

		{#if packet}
			<span
				class="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-[1px] bg-border-brand"
				style:left="{packet.x}px"
				style:top="{packet.y}px"
			></span>
		{/if}

		<div
			class={[
				'panel absolute rounded px-3 py-2',
				path.compact ? 'right-6 left-6' : '-translate-y-1/2',
				arriving && 'arriving',
			]}
			style:left={path.compact ? undefined : `${path.panel.x}px`}
			style:right={path.compact ? undefined : '24px'}
			style:top="{path.panel.y}px"
		>
			<p class="flex items-baseline gap-3 text-[12px] leading-5">
				<span class="w-16 shrink-0 text-foreground-lighter">Input</span>
				<span class="font-mono text-foreground-default tabular-nums whitespace-nowrap">
					sku: "{sku}"
				</span>
			</p>
			<p class="mt-1 flex items-baseline gap-3 text-[12px] leading-5">
				<span class="w-16 shrink-0 text-foreground-lighter">Returned</span>
				<span class="font-mono text-foreground-default tabular-nums whitespace-nowrap">
					holdId: "{holdId}"
				</span>
			</p>
		</div>
	</div>
</LandingPageFeatureVisualStage>

<style>
	.panel {
		background: var(--color-background-surface-100);
		border: 1px solid var(--color-border-strong);
		transition: border-color 180ms ease;
	}

	.panel.arriving {
		border-color: var(--color-border-brand);
	}
</style>
