<script lang="ts">
	import { onMount } from 'svelte';
	import type { ProjectApiKeySummary, ProjectDsnSummary } from '~core/data-types';
	import type { ProjectSchema } from '~db/schemas';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Wrapper } from '~ui/lib/components';
	import { fetchProject, fetchProjectSettings } from '../lib';
	import { ProjectApiKeysView, ProjectIngestionSettings } from '.';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	let loading = $state<boolean>(true);
	let errorMessage = $state<string | null>(null);
	let project = $state<ProjectSchema | null>(null);
	let dsns = $state<ProjectDsnSummary[]>([]);
	let apiKeys = $state<ProjectApiKeySummary[]>([]);

	const loadSettings = async () => {
		const [projectResult, settingsResult] = await Promise.all([
			fetchProject(projectId),
			fetchProjectSettings(projectId),
		]);

		if (projectResult.success && projectResult.project && settingsResult.success) {
			project = projectResult.project;
			dsns = settingsResult.dsns;
			apiKeys = settingsResult.apiKeys;
			errorMessage = null;
			return;
		}

		errorMessage =
			projectResult.errorMessage ??
			settingsResult.errorMessage ??
			'Failed to fetch project settings';
	};

	onMount(async () => {
		try {
			await loadSettings();
		} finally {
			loading = false;
		}
	});
</script>

<Wrapper
  contained
  class="flex h-full min-h-0 flex-col overflow-y-auto pt-12 pb-6 no-scrollbar"
>
  <h1 class="text-2xl font-medium tracking-tight text-foreground-default pb-5">
    Settings
  </h1>

  {#if loading}
  <div class="flex gap-2 items-center text-sm text-foreground-light">

      <LoadingSpinnerSvg />
      <span>Loading settings…</span>
    </div>
  {:else if errorMessage}
    <div
      class="rounded-lg border border-border-default bg-background-surface-100 px-4 py-8 text-sm text-error"
    >
      {errorMessage}
    </div>
  {:else if project}
    <div class="flex flex-col gap-10">
      <ProjectIngestionSettings
        projectId={project.id}
        allowedOrigins={project.allowed_origins}
        {dsns}
        onOriginsUpdated={(origins) => {
          if (project) {
            project.allowed_origins = origins;
          }
        }}
        onDsnsChanged={loadSettings}
      />
      <ProjectApiKeysView {project} {apiKeys} onChanged={loadSettings} />
    </div>
  {/if}
</Wrapper>
