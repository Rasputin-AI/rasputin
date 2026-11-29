<script lang="ts">
	interface Props {
		percent: number;
	}

	let { percent }: Props = $props();

	const width = $derived(Math.min(100, Math.max(0, percent)));
</script>

<div class="h-1.5 overflow-hidden rounded-full bg-background-alternative">
	<div class="h-full rounded-full bg-foreground-default" style:width="{width}%"></div>
</div>
