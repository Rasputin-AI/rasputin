<script lang="ts">
	import { page } from '$app/state';
	import { ProjectPageHead } from '$lib/layouts/dashboard-layout';
	import { Functions } from '$lib/pages/functions';
</script>

<ProjectPageHead />

{#if page.params.projectId}
	<Functions projectId={page.params.projectId} />
{/if}
