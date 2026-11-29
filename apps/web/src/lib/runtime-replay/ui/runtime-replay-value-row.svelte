<script lang="ts">
	import type { KnownReplayBinding } from '~core/lib/runtime-replay';
	import { ChevronDownSvg, ChevronRightSvg } from '~ui/lib/assets';
	import {
		type PresentedReplayValue,
		presentedReplayValueClass,
		presentedReplayValueExpandable,
		presentedReplayValuePreview,
		presentReplayBinding,
	} from '../lib';
	import RuntimeReplayValueRow from './runtime-replay-value-row.svelte';

	interface Props {
		name?: string;
		index?: number;
		binding?: KnownReplayBinding;
		value?: PresentedReplayValue;
		depth?: number;
	}

	let { name, index, binding, value, depth = 0 }: Props = $props();

	const presented = $derived(value ?? (binding ? presentReplayBinding(binding) : null));
	let open = $state(false);
	let showDetail = $state(false);
	const expandable = $derived(presented ? presentedReplayValueExpandable(presented) : false);
	const label = $derived(presented ? presentedReplayValuePreview(presented) : '');
	const hiddenCount = $derived(
		presented?.type === 'array' &&
			presented.items &&
			presented.length &&
			presented.length > presented.items.length
			? presented.length - presented.items.length
			: 0,
	);
</script>

{#if presented}
	<div class="leading-6">
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class={['group flex items-start gap-1.5 rounded-sm px-1 -mx-1', expandable && 'cursor-pointer hover:bg-background-surface-100']}
			style:padding-left={depth ? `${depth * 14}px` : undefined}
			onclick={expandable ? () => (open = !open) : undefined}
		>
			<span class="mt-1.5 w-3.5 shrink-0 text-foreground-lighter">
				{#if expandable}
					{#if open}
						<ChevronDownSvg class="size-3.5" />
					{:else}
						<ChevronRightSvg class="size-3.5" />
					{/if}
				{/if}
			</span>
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-baseline gap-x-1.5">
					{#if name !== undefined}
						<span class="text-foreground-default">{name}:</span>
					{/if}
					{#if index !== undefined}
						<span class="tabular-nums text-foreground-default">{index}:</span>
					{/if}
					{#if presented.status === 'unavailable' || presented.status === 'omitted'}
						<span class="text-foreground-lighter italic">{label}</span>
					{:else}
						<span class={presentedReplayValueClass(presented)}>{label}</span>
					{/if}
				</div>
				{#if presented.status === 'partial' && presented.note}
					<div class="mt-0.5 text-xs text-foreground-lighter">{presented.note}</div>
				{/if}
				{#if presented.detail}
					<button
						type="button"
						tabindex="-1"
						class="mt-0.5 text-xs text-foreground-lighter underline decoration-dotted underline-offset-2 hover:text-foreground-default"
						onclick={(event) => {
							event.stopPropagation();
							showDetail = !showDetail;
						}}
					>
						{showDetail ? 'Hide details' : 'Details'}
					</button>
				{/if}
				{#if showDetail && presented.detail}
					<div
						class="mt-1 max-w-[34ch] rounded-sm border border-border-default bg-background-alternative px-2 py-1.5 text-xs leading-relaxed text-foreground-lighter"
					>
						{presented.detail}
					</div>
				{/if}
			</div>
		</div>
		{#if open && presented.type === 'object' && presented.entries}
			{#each presented.entries as entry (`${entry.key}`)}
				<RuntimeReplayValueRow name={entry.key} value={entry.value} depth={depth + 1} />
			{/each}
		{/if}
		{#if open && presented.type === 'array' && presented.items}
			{#each presented.items as item, itemIndex (`${itemIndex}`)}
				<RuntimeReplayValueRow index={itemIndex} value={item} depth={depth + 1} />
			{/each}
			{#if hiddenCount > 0}
				<div class="px-1 text-xs text-foreground-lighter" style:padding-left={`${(depth + 1) * 14 + 20}px`}>
					{presented.status === 'partial' ? 'Showing captured portion · ' : ''}{hiddenCount} more not
					retained
				</div>
			{/if}
		{/if}
	</div>
{/if}
