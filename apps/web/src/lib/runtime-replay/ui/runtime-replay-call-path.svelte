<script lang="ts">
	import { ChevronRightSvg } from '~ui/lib/assets';
	import type { ReplayNavigatorAncestor } from '../lib/present-call-navigator';

	interface Props {
		ancestors: ReplayNavigatorAncestor[];
		onSelect: (key: string) => void;
	}

	let { ancestors, onSelect }: Props = $props();

	const current = $derived(ancestors.at(-1) ?? null);
	const parents = $derived(ancestors.slice(0, -1));
</script>

{#if current}
	<nav
		class="flex min-w-0 flex-wrap items-center gap-0.5 border-b border-border-default px-4 py-2.5"
		aria-label="Call path"
	>
		{#each parents as ancestor (ancestor.key)}
			<span class="flex min-w-0 items-center">
				<button
					type="button"
					tabindex="-1"
					class="truncate rounded px-1 py-0.5 font-mono text-[12.5px] text-foreground-lighter hover:bg-background-surface-100 hover:text-foreground-default"
					onclick={() => onSelect(ancestor.key)}
				>
					{ancestor.label}
					{#if ancestor.occurrence}
						<span class="tabular-nums">
							{ancestor.occurrence.index} of {ancestor.occurrence.of}
						</span>
					{/if}
				</button>
				<span class="mx-0.5 text-foreground-lighter" aria-hidden="true">
					<ChevronRightSvg class="size-3" />
				</span>
			</span>
		{/each}
		<span class="truncate font-mono text-[12.5px] text-foreground-default" aria-current="location">
			{current.label}
			{#if current.occurrence}
				<span class="tabular-nums text-foreground-lighter">
					{current.occurrence.index} of {current.occurrence.of}
				</span>
			{/if}
		</span>
	</nav>
{/if}
