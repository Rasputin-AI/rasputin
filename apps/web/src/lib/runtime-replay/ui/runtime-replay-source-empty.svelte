<script lang="ts">
	import type { ReplaySourceEmptyState } from '../lib';

	interface Props {
		empty: ReplaySourceEmptyState;
	}

	let { empty }: Props = $props();
</script>

<div class="flex flex-1 h-full flex-col items-center justify-center px-8 text-center">
	<div class="max-w-sm">
	    <p class="text-sm text-pretty text-foreground-default">{empty.title}</p>
		{#if empty.sub}
			<p class="mt-1.5 text-[13px] leading-relaxed text-pretty text-foreground-lighter">{empty.sub}</p>
		{/if}
		{#if empty.path}
			<p class="mt-3 font-mono text-[11px] text-foreground-lighter">{empty.path}</p>
		{/if}
	</div>
</div>
