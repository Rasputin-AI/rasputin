<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import ErrorGroups from '$lib/pages/error-groups/ui/error-groups.svelte';
	import { selectedEnvironment } from '$lib/shared/stores';

	let { children }: { children: Snippet } = $props();
</script>

{#if page.params.projectId}
	{#key `${page.params.projectId}:${$selectedEnvironment}`}
		<ErrorGroups
			projectId={page.params.projectId}
			errorGroupId={page.params.errorGroupId}
			environment={$selectedEnvironment}
		>
			{@render children()}
		</ErrorGroups>
	{/key}
{/if}
