<script lang="ts">
	import { page } from '$app/state';
	import { ProjectPageHead } from '$lib/layouts/dashboard-layout';
	import { ProjectSettingsView } from '$lib/pages/project/ui';
</script>

<ProjectPageHead />

{#if page.params.projectId}
	<ProjectSettingsView projectId={page.params.projectId} />
{/if}
