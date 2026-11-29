<script lang="ts">
	import { page } from '$app/state';
	import { ProjectPageHead } from '$lib/layouts/dashboard-layout';
	import { ErrorGroups } from '$lib/pages/error-groups';
</script>

<ProjectPageHead />

{#if page.params.projectId}
	<ErrorGroups projectId={page.params.projectId} />
{/if}
