<script lang="ts">
	import { page } from '$app/state';
	import { ProjectPageHead } from '$lib/layouts/dashboard-layout';
	import { ProjectIntegrationsView } from '$lib/pages/project/ui';
</script>

<ProjectPageHead />

{#if page.params.projectId}
	<ProjectIntegrationsView projectId={page.params.projectId} />
{/if}
