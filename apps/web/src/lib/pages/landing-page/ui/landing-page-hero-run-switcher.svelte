<script lang="ts">
	import { Stack2Svg, WorldSvg } from '~ui/lib/assets';
	import { SAMPLE_RUNS, type SampleRun } from '../lib/landing-page-hero-sample-runs';

	interface Props {
		run: SampleRun;
		delay?: string;
		shown?: boolean;
		onselect: (run: SampleRun) => void;
	}

	let { run, delay = '0ms', shown = true, onselect }: Props = $props();
</script>

<div
	class="switcher"
	class:is-ready={shown}
	style:--reveal-delay={delay}
	data-hero-switcher
	role="group"
	aria-label="Sample runs"
>
	{#each SAMPLE_RUNS as option (option.id)}
		<button
			type="button"
			class="option"
			aria-pressed={option === run}
			aria-label={option.label}
			onclick={() => onselect(option)}
		>
			{#if option.id === 'invoice-import'}
				<Stack2Svg class="size-3 shrink-0" />
			{:else}
				<WorldSvg class="size-3 shrink-0" />
			{/if}
			<span>{option.short}</span>
		</button>
	{/each}
</div>

<style>
	.switcher {
		position: absolute;
		left: 1.5rem;
		top: 2rem;
		width: auto;
		display: flex;
		gap: 2px;
		padding: 3px;
		border: 1px solid var(--color-border-default);
		border-radius: 6px;
		background: var(--color-background-default);
		opacity: 0;
		pointer-events: none;
	}

	.switcher.is-ready {
		animation: switcher-in 240ms ease-out var(--reveal-delay) both;
	}

	@keyframes switcher-in {
		from {
			opacity: 0;
			pointer-events: none;
		}
		to {
			opacity: 1;
			pointer-events: auto;
		}
	}

	.option {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 5px 8px;
		min-height: 0;
		border: 1px solid transparent;
		border-radius: 4px;
		cursor: pointer;
		font-size: 12px;
		line-height: 1.2;
		color: var(--color-foreground-default);
		background: transparent;
	}

	.option:hover {
		background: var(--color-background-surface-100);
	}

	.option[aria-pressed='true'] {
		border-color: var(--color-border-strong);
		background: var(--color-background-surface-200);
	}

	.option:focus-visible {
		outline: 2px solid var(--color-border-brand);
		outline-offset: 1px;
	}

	@media (width < 80rem) {
		.switcher,
		.switcher.is-ready {
			position: relative;
			left: auto;
			top: auto;
			width: auto;
			max-width: 22rem;
			margin: 56px auto 40px;
			opacity: 1;
			pointer-events: auto;
			animation: none;
		}

		.option {
			flex: 1;
			justify-content: center;
			padding-block: 8px;
		}
	}

	@media (width < 40rem) {
		.switcher {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.switcher,
		.switcher.is-ready {
			animation: none;
			opacity: 1;
			pointer-events: auto;
		}
	}
</style>
