<script lang="ts">
	interface Props {
		label: string;
		value: number;
		destructive?: boolean;
	}

	let { label, value, destructive = false }: Props = $props();
</script>

<div class="rounded-lg border border-border-default bg-background-surface-100 px-4 py-3">
	<p class="text-xs text-foreground-lighter">
		{label}
	</p>
	<p
		class="mt-1 text-2xl font-medium tracking-tight {destructive
			? 'text-destructive-default'
			: 'text-foreground-default'}"
	>
		{value}
	</p>
</div>
