<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ROUTES } from '~core/constants';
	import type { ProjectSchema } from '~db/schemas';
	import { LoadingSpinnerSvg, PlusSvg } from '~ui/lib/assets';
	import { Button, Wrapper } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { fetchProjects } from '../lib';
	import { CreateProjectModal, DeleteProjectModal, ProjectRecord } from '.';

	let loading = $state<boolean>(true);
	let projects = $state<ProjectSchema[]>([]);
	let errorMessage = $state<string | null>(null);

	const openCreateProjectModal = () => {
		modals.show({
			title: 'Add project',
			component: CreateProjectModal,
			componentProps: {
				onCreated: ({ project }) => {
					projects = [...projects, project];

					void goto(ROUTES.web.dashboard.projectIntegrations(project.id), {
						replaceState: true,
						keepFocus: true,
						noScroll: true,
					});
				},
			},
		});
	};

	const openDeleteProjectModal = (project: ProjectSchema) => {
		modals.show({
			title: 'Delete project',
			component: DeleteProjectModal,
			componentProps: {
				project,
				onDeleted: ({ success }) => {
					if (success) {
						projects = projects.filter((p) => p.id !== project.id);
					}
				},
			},
		});
	};

	const loadProjects = async () => {
		const response = await fetchProjects();
		if (response.success) {
			projects = response.projects;
			errorMessage = null;
		} else {
			errorMessage = response.errorMessage ?? 'Failed to fetch projects';
		}
	};

	onMount(async () => {
		try {
			await loadProjects();
		} finally {
			loading = false;
		}
	});
</script>

<Wrapper
  contained
  class="no-scrollbar flex h-full min-h-0 flex-col pt-12 pb-6"
>
  <div class="mx-auto flex w-full flex-col">
    {#if loading}
      <div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
        <LoadingSpinnerSvg />
        <span>Loading projects…</span>
      </div>
    {:else if errorMessage}
      <p class="py-10 text-center text-sm text-error">{errorMessage}</p>
    {:else}
      <div class="flex flex-col gap-5 pb-5">
        <div class="flex items-start justify-between gap-4">
          <h1
            class="text-2xl font-medium tracking-tight text-foreground-default"
          >
            Projects
          </h1>
          <Button primary sm onclick={openCreateProjectModal}>
            {#snippet icon()}
              <PlusSvg />
            {/snippet}
            Add project
          </Button>
        </div>
      </div>

      <div
        class="flex flex-col divide-y divide-border-default border-y border-border-default"
      >
        {#each projects as project (project.id)}
          <ProjectRecord {project} {openDeleteProjectModal} />
        {/each}
      </div>
    {/if}
  </div>
</Wrapper>
