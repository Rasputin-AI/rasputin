<script lang="ts">
	import { type Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { setDashboardProject } from '$lib/layouts/dashboard-layout/lib/dashboard-project-context';
	import { setActiveOrganization } from '$lib/layouts/dashboard-layout/lib/org-switcher-api';
	import { fetchProject } from '$lib/pages/project/lib/fetch-project';
	import { projectContext, user } from '$lib/shared/stores';
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import type { ProjectSchema } from '~db/schemas';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let project = $state<ProjectSchema | null>(null);
	let loadRequest = 0;

	const loadProject = async (projectId: string | undefined) => {
		if (projectId && project?.id === projectId) return;

		const request = ++loadRequest;
		if (!projectId) {
			projectContext.clear();
			project = null;
			errorMessage = 'Project ID is required';
			loading = false;
			return;
		}

		loading = true;
		errorMessage = null;
		const [result] = await Promise.all([fetchProject(projectId), projectContext.load(projectId)]);
		if (request !== loadRequest) return;

		if (!result.success || !result.project) {
			project = null;
			errorMessage = result.errorMessage ?? 'Failed to fetch project';
			loading = false;
			return;
		}

		if (result.project.organization_id !== $user?.organization?.id) {
			try {
				await setActiveOrganization(result.project.organization_id);
				await user.refresh();
			} catch (error: unknown) {
				if (request !== loadRequest) return;
				errorMessage = error instanceof Error ? error.message : 'Failed to switch organization';
				loading = false;
				return;
			}
		}

		if (request !== loadRequest) return;
		project = result.project;
		errorMessage = null;
		loading = false;
	};

	afterNavigate(() => {
		void loadProject(page.params.projectId);
	});

	setDashboardProject(() => project);
</script>

{#if loading || !project}
	<Head
		title={loading ? 'Loading project' : 'Project'}
		description={WEB_APP_PAGE_HEAD.projectLoading.description}
	/>
{/if}

{#if loading}
	<div class="flex grow items-center justify-center gap-2 py-10 text-sm text-foreground-light">
		<LoadingSpinnerSvg />
		<span>Loading project…</span>
	</div>
{:else if errorMessage}
	<p class="flex grow items-center justify-center py-10 text-center text-sm text-error">
		{errorMessage}
	</p>
{:else if project}
	{@render children()}
{/if}
