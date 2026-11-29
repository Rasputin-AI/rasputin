<script lang="ts">
	interface Props {
		tags: string[];
		class?: string;
	}

	let { tags, class: className = '' }: Props = $props();
</script>

<ul class={['m-0 flex list-none flex-wrap gap-2 p-0', className]}>
	{#each tags as tag (tag)}
		<li
			class="rounded-full border border-border-default bg-background-surface-100 px-2.5 py-0.5 text-xs text-foreground-light"
		>
			{tag}
		</li>
	{/each}
</ul>
