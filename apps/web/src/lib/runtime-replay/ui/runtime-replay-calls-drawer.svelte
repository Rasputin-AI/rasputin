<script lang="ts">
	import type { RuntimeReplayNode } from '~core/lib/runtime-replay';
	import { XSvg } from '~ui/lib/assets';
	import { recordedCallCount } from '../lib';
	import RuntimeReplayCallsNode from './runtime-replay-calls-node.svelte';

	interface Props {
		roots: RuntimeReplayNode[];
		open: boolean;
		selectedKey: string | null;
		onSelect: (key: string) => void;
		onClose: () => void;
	}

	let { roots, open, selectedKey, onSelect, onClose }: Props = $props();

	const total = $derived(recordedCallCount(roots));
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="absolute inset-0 z-30 bg-black/40" onclick={onClose}></div>
	<aside
		class="absolute inset-y-0 left-0 z-40 flex w-[340px] max-w-[85%] flex-col border-r border-border-strong bg-background-alternative shadow-2xl"
	>
		<div class="flex items-center justify-between border-b border-border-default px-3 py-2.5">
			<div class="flex items-baseline gap-2">
				<span class="text-[11px] font-medium tracking-[0.08em] text-foreground-lighter uppercase">
					Calls
				</span>
				<span class="text-[11px] tabular-nums text-foreground-lighter">{total} recorded</span>
			</div>
			<button
				type="button"
				tabindex="-1"
				class="rounded-md p-1 text-foreground-lighter hover:bg-background-surface-100 hover:text-foreground-default"
				aria-label="Close calls"
				onclick={onClose}
			>
				<XSvg class="size-3.5" />
			</button>
		</div>
		<div class="flex-1 overflow-auto p-2">
			{#each roots as node (node.key)}
				{#if node.kind === 'call'}
					<RuntimeReplayCallsNode call={node} depth={0} {selectedKey} {onSelect} />
				{:else}
					<div class="px-2 py-1 font-mono text-[12.5px] text-foreground-lighter">
						{node.name} ×{node.suppressedCallCount}
					</div>
				{/if}
			{/each}
		</div>
	</aside>
{/if}
