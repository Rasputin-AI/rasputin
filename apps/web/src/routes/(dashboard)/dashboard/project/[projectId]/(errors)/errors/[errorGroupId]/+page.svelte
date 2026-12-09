<script lang="ts">
	import { page } from '$app/state';
	import ErrorGroupPage from '$lib/pages/error-group/ui/error-group-page.svelte';
	import { selectedEnvironment } from '$lib/shared/stores';

	const investigation = $derived(
		page.state.errorGroupInvestigation === undefined
			? page.url.searchParams.get('investigation')
			: page.state.errorGroupInvestigation,
	);
</script>

{#if page.params.projectId && page.params.errorGroupId}
	<ErrorGroupPage
		projectId={page.params.projectId}
		errorGroupId={page.params.errorGroupId}
		environment={$selectedEnvironment}
		{investigation}
	/>
{/if}
