<script lang="ts">
	import { MISSING_DURATION_LABEL, replayCallTimingLabel } from '~core/lib/runtime-replay';
	import { Tooltip } from '~ui/lib/components';
	import type { SelectedReplayCallDetails } from '../lib/replay-debugger-view';
	import RuntimeReplayValueRow from './runtime-replay-value-row.svelte';

	interface Props {
		call: SelectedReplayCallDetails | null;
		outcome: 'open' | 'return' | 'throw';
		suppressedCopy: string | null;
		missingDurationTooltip: string;
	}

	let { call, outcome, suppressedCopy, missingDurationTooltip }: Props = $props();

	const timing = $derived(call ? replayCallTimingLabel(call.durationMs, outcome) : null);
</script>

<div class="flex min-h-0 flex-col">
	{#if call}
		<section class="px-4 py-4">
			<h2 class="mb-2 text-xs font-medium tracking-[0.08em] text-foreground-lighter uppercase">
				Current call
			</h2>

			<div class="mb-3 flex items-center gap-2">
				<span class="font-mono text-sm text-foreground-default">{call.name}</span>
				{#if timing}
					<span class="inline-flex items-center gap-1 text-xs text-foreground-lighter">
						<span class="tabular-nums">{timing}</span>
						{#if timing === MISSING_DURATION_LABEL}
							<Tooltip content={missingDurationTooltip} classes={{ helpIcon: 'size-3.5' }} />
						{/if}
					</span>
				{/if}
			</div>

			{#if suppressedCopy}
				<p
					class="mb-4 rounded-md border border-border-default bg-background-surface-100 px-3 py-2 text-xs leading-relaxed text-pretty text-foreground-lighter"
				>
					{suppressedCopy}
				</p>
			{/if}

			{#if call.arguments.length > 0}
				<div class="mb-4">
					<div class="mb-1.5 text-xs text-foreground-lighter">Arguments</div>
					<div class="font-mono text-[13.5px]">
						{#each call.arguments as binding (`arg:${binding.name}`)}
							<RuntimeReplayValueRow name={binding.name} binding={binding} />
						{/each}
					</div>
				</div>
			{/if}

			{#if call.threw !== undefined}
				<div class="mb-1">
					<div class="mb-1.5 text-xs font-medium tracking-[0.08em] text-pill-error-fg uppercase">
						Threw
					</div>
					<div
						class="rounded-md border border-pill-error-border bg-pill-error-bg px-3 py-2 font-mono text-[13.5px]"
					>
						<RuntimeReplayValueRow binding={{ name: 'error', value: call.threw }} />
					</div>
				</div>
			{:else if call.returnedAs}
				<div>
					<div class="mb-1.5 text-xs text-foreground-lighter">
						{call.returnedAs.name ? `Returned as ${call.returnedAs.name}` : 'Returned'}
					</div>
					<div class="font-mono text-[13.5px]">
						<RuntimeReplayValueRow
							name={call.returnedAs.name ?? undefined}
							binding={{ name: call.returnedAs.name ?? 'value', value: call.returnedAs.value }}
						/>
					</div>
				</div>
			{:else if outcome === 'open'}
				<p class="text-[13.5px] leading-relaxed text-pretty text-foreground-lighter">
					The recording ended before this call completed.
				</p>
			{/if}
		</section>
	{/if}
</div>
