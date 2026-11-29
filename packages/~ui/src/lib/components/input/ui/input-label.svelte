<script lang="ts">
	import Tooltip from '../../tooltip.svelte';

	interface Props {
		forId: string;
		label: string;
		hint?: string;
	}

	let { forId, label, hint }: Props = $props();
</script>

<div class="flex items-center gap-1.5">
	<label for={forId} class="text-sm font-medium text-foreground-default">
		{label}
	</label>
	{#if hint}
		<Tooltip content={hint} />
	{/if}
</div>
