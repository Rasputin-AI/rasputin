<script lang="ts">
	let { message }: { message?: string } = $props();
</script>

<div class="flex items-center gap-3 py-3" role="status" aria-label={message ?? 'Rasputin is working'}>
	<img
		src="/logos/rasputin-logo-transparent-bg-v1.png"
		alt=""
		draggable="false"
		class="size-6 select-none motion-safe:animate-pulse"
	/>

	{#if message}
		<span class="text-sm text-foreground-light">{message}</span>
	{/if}
</div>
