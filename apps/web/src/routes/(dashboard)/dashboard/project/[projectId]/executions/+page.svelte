<script lang="ts">
	import { page } from '$app/state';
	import { ProjectPageHead } from '$lib/layouts/dashboard-layout';
	import { Executions } from '$lib/pages/executions';
</script>

<ProjectPageHead />

{#if page.params.projectId}
	<Executions projectId={page.params.projectId} />
{/if}
