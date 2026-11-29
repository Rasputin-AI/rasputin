<script lang="ts">
	import type { ReplayHealthFacet } from '../lib';
	import { replayHealthWord } from '../lib';

	interface Props {
		facet: ReplayHealthFacet;
	}

	let { facet }: Props = $props();

	let open = $state(false);
	const expandable = $derived(Boolean(facet.detail));
	const word = $derived(replayHealthWord(facet.state));
	const dot = $derived(
		facet.state === 'available'
			? 'bg-pill-success-fg'
			: facet.state === 'partial'
				? 'bg-pill-warning-fg'
				: 'bg-pill-error-fg',
	);
</script>

<li>
	<button
		type="button"
		tabindex="-1"
		disabled={!expandable}
		class={['flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px]', expandable && 'hover:bg-background-surface-100']}
		onclick={() => (open = !open)}
	>
		<span class={['size-1.5 shrink-0 rounded-full', dot]}></span>
		<span class="text-foreground-default">{facet.label}</span>
		<span
			class={[
				'ml-auto text-[11px]',
				facet.state === 'available' ? 'text-foreground-lighter' : 'text-foreground-light',
			]}
		>
			{word}
		</span>
	</button>
	{#if expandable && open}
		<p
			class="mx-2 mt-0.5 mb-1 rounded-md border border-border-default bg-background-alternative px-2.5 py-2 text-[11.5px] leading-relaxed text-pretty text-foreground-lighter"
		>
			{facet.detail}
			{#if facet.technical}
				<span class="mt-1 block font-mono text-[11px] text-foreground-lighter">{facet.technical}</span>
			{/if}
		</p>
	{/if}
</li>
