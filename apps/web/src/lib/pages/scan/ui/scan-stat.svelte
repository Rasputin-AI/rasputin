<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Tooltip } from '~ui/lib/components';

	interface Props {
		label: string;
		hint?: string;
		icon: Snippet;
		children: Snippet;
	}

	let { label, hint, icon, children }: Props = $props();
</script>

<div class="min-w-0 max-w-full">
	<dt class="flex items-center gap-2 text-xs text-foreground-lighter">
		<span class="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
			{@render icon()}
		</span>
		{label}
		{#if hint}
			<Tooltip content={hint} />
		{/if}
	</dt>
	<!-- Indented by the icon and its gap, so the value lines up with the label. -->
	<dd class="mt-1 truncate pl-6 text-sm font-medium tabular-nums text-foreground-default">
		{@render children()}
	</dd>
</div>
