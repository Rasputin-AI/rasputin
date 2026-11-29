<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		step: number;
		last?: boolean;
		children: Snippet;
	}

	let { step, last = false, children }: Props = $props();
</script>

<li
	class={[
		'grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[1.75rem_minmax(0,1fr)] sm:gap-x-3',
		!last && 'relative pb-10',
	]}
>
	{#if !last}
		<div
			class="absolute top-8 bottom-0 left-3.75 w-px bg-border-default sm:top-7 sm:left-3.25"
			aria-hidden="true"
		></div>
	{/if}
	<div
		class="z-10 grid size-8 place-items-center rounded-full border border-border-strong bg-background-surface-100 font-mono text-xs leading-none sm:size-7"
	>
		{step}
	</div>
	<div class="pt-0.5 sm:pt-0">
		{@render children()}
	</div>
</li>
