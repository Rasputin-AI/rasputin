<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		detailsUnavailable: boolean;
		buttonClass: string;
		open: boolean;
		onOpen: () => void;
		children: Snippet;
	}

	let { detailsUnavailable, buttonClass, open, onOpen, children }: Props = $props();
</script>

<div class="relative">
	<button
		type="button"
		tabindex="-1"
		aria-label={detailsUnavailable
			? 'Execution captured, some details unavailable'
			: 'Execution captured'}
		class={['flex items-center gap-1.5 px-2 py-1', buttonClass]}
		onclick={onOpen}
	>
		<span class="size-1.5 shrink-0 rounded-full bg-pill-success-fg"></span>
		<span class="whitespace-nowrap">
			Execution captured
			{#if detailsUnavailable}
				<span class="text-foreground-lighter" aria-hidden="true"> · </span>
				Some details unavailable
			{/if}
		</span>
	</button>
	{#if open}
		{@render children()}
	{/if}
</div>
