<script lang="ts">
	import { Tooltip } from '~ui/lib/components';
	import { coveragePercent, coverageSummary, type ScanApp } from '../lib/describe-scan';

	interface Props {
		app: ScanApp;
	}

	let { app }: Props = $props();

	/** Left out for apps Rasputin cannot record, which get an empty ring. */
	const percent = $derived(coveragePercent(app));
	const summary = $derived(coverageSummary(app));
</script>

<Tooltip content={summary} classes={{ container: 'shrink-0' }}>
	<span class="relative block size-16">
		<svg viewBox="0 0 36 36" class="size-full -rotate-90" aria-hidden="true">
			<circle cx="18" cy="18" r="16" fill="none" stroke-width="3" class="stroke-border-default" />
			{#if percent}
				<circle
					cx="18"
					cy="18"
					r="16"
					fill="none"
					stroke-width="3"
					stroke-linecap="round"
					pathLength="100"
					stroke-dasharray="{percent} 100"
					class="stroke-pill-success-fg"
				/>
			{/if}
		</svg>
		<span
			class="absolute inset-0 flex items-center justify-center text-sm font-medium tabular-nums text-foreground-default"
			aria-hidden="true"
		>
			{#if percent === undefined}
				<span class="text-foreground-lighter">–</span>
			{:else}
				{percent}%
			{/if}
		</span>
		<span class="sr-only">{summary}</span>
	</span>
</Tooltip>
