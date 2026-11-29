<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		footer?: Snippet;
	}

	let { children, footer }: Props = $props();
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
	<div class="flex flex-col gap-4 overflow-y-auto px-5 py-4">
		{@render children()}
	</div>

	{#if footer}
		<footer class="shrink-0 border-t border-border-default px-5 py-4">
			{@render footer()}
		</footer>
	{/if}
</div>
