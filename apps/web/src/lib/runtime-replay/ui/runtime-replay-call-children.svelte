<script lang="ts">
	import { replayCallTimingLabel, replaySuppressedTimingLabel } from '~core/lib/runtime-replay';
	import { CheckSvg, ExclamationCircleSvg } from '~ui/lib/assets';
	import type { ReplayNavigatorChild } from '../lib/present-call-navigator';

	interface Props {
		rows: ReplayNavigatorChild[];
		inspectedKey: string | null;
		onSelect: (key: string) => void;
		onEnter: (key: string) => void;
	}

	let { rows, inspectedKey, onSelect, onEnter }: Props = $props();
</script>

{#if rows.length > 0}
	<section class="border-t border-border-default px-4 py-4">
		<h2 class="mb-2 text-xs font-medium tracking-[0.08em] text-foreground-lighter uppercase">
			Called
		</h2>
		<div class="flex flex-col">
			{#each rows as child (child.key)}
				{#if child.kind === 'suppressed'}
					<p class="py-1.5 font-mono text-[12.5px] leading-relaxed text-foreground-lighter">
						{child.suppressedCallCount} similar {child.label} calls were summarized. Individual
						arguments and results were not retained. Durations:
						{replaySuppressedTimingLabel(child)}.
					</p>
				{:else}
					<button
						type="button"
						tabindex="-1"
						class={[
							'flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[12.5px]',
							inspectedKey === child.key
								? 'bg-pill-info-bg text-foreground-default'
								: 'text-foreground-light hover:bg-background-surface-100',
						]}
						aria-current={inspectedKey === child.key ? 'true' : undefined}
						title="Double-click to open this function"
						onclick={() => onSelect(child.key)}
						ondblclick={() => onEnter(child.key)}
					>
						{#if child.outcome === 'throw'}
							<ExclamationCircleSvg class="size-3 shrink-0 text-pill-error-fg" />
						{:else if child.outcome === 'return'}
							<CheckSvg class="size-3 shrink-0 text-foreground-lighter" />
						{:else}
							<span class="size-3 shrink-0"></span>
						{/if}
						<span class="min-w-0 truncate font-mono">{child.label}</span>
						{#if child.occurrence}
							<span class="shrink-0 tabular-nums text-foreground-lighter">
								{child.occurrence.index} of {child.occurrence.of}
							</span>
						{/if}
						{#if replayCallTimingLabel(child.durationMs, child.outcome)}
							<span
								class="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-foreground-lighter"
							>
								{replayCallTimingLabel(child.durationMs, child.outcome)}
							</span>
						{/if}
					</button>
				{/if}
			{/each}
		</div>
	</section>
{/if}
