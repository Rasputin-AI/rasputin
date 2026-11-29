<script lang="ts">
	import { page } from '$app/state';
	import { startGithubConnect } from '$lib/shared/github';
	import { orgIntegrations } from '$lib/shared/stores';
	import type { GithubInstallationRepo } from '~core/data-types';
	import type { GithubProjectIntegrationSchema } from '~db/schemas';
	import { PlugConnectedSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { fetchGithubRepos, updateProjectGithub } from '../lib';
	import { ProjectGithubSettingsConnected, ProjectGithubSettingsHeader } from '.';

	interface Props {
		projectId: string;
		githubIntegration: GithubProjectIntegrationSchema | null;
		onGithubIntegrationUpdated: (integration: GithubProjectIntegrationSchema | null) => void;
	}

	let { projectId, githubIntegration, onGithubIntegrationUpdated }: Props = $props();

	let connecting = $state<boolean>(false);
	let reposLoading = $state<boolean>(false);
	let saving = $state<boolean>(false);
	let errorMessage = $state<string | null>(null);
	let repos = $state<GithubInstallationRepo[]>([]);
	let selectedRepo = $state<string | null>(null);
	let reposLoaded = $state<boolean>(false);

	const selectedInstallationId = $derived(
		repos.find((repo) => repo.full_name === selectedRepo)?.github_installation_id ?? null,
	);

	const isConnected = $derived(
		!$orgIntegrations.summary.loading && $orgIntegrations.summary.data?.github.connected,
	);

	const savedRepo = $derived(githubIntegration?.config.repo_full_name ?? null);

	const isDirty = $derived(selectedRepo !== savedRepo);

	$effect(() => {
		selectedRepo = githubIntegration?.config.repo_full_name ?? null;
	});

	$effect(() => {
		if ($orgIntegrations.summary.loading || !$orgIntegrations.summary.data?.github.connected) {
			reposLoaded = false;
			return;
		}

		if (reposLoaded) return;

		reposLoaded = true;
		void loadRepos();
	});

	const loadRepos = async () => {
		reposLoading = true;
		const result = await fetchGithubRepos();
		repos = result.repos;
		errorMessage = result.errorMessage ?? null;
		reposLoading = false;
	};

	const startConnect = async () => {
		if (connecting || $orgIntegrations.summary.loading) return;

		connecting = true;
		try {
			await startGithubConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};

	const handleSave = async () => {
		saving = true;
		try {
			const result = await updateProjectGithub({
				projectId,
				github_installation_id: selectedInstallationId,
				github_repo_full_name: selectedRepo,
			});

			if (!result.success) {
				toasts.error(result.errorMessage ?? 'Failed to save repository settings');
				return;
			}

			toasts.success('Repository settings saved');
			onGithubIntegrationUpdated(result.githubIntegration);
		} finally {
			saving = false;
		}
	};
</script>

<section class="flex flex-col gap-3">
  <ProjectGithubSettingsHeader />

  {#if $orgIntegrations.summary.loading}
    <div class="flex w-fit items-center gap-2 pl-12">
      <div
        class="h-8 w-52 animate-pulse rounded-md bg-background-alternative"
      ></div>
    </div>
  {:else if !isConnected}
    <div class="pl-12">
      <Button sm onclick={startConnect} loading={connecting}>
        {#snippet icon()}
          <PlugConnectedSvg />
        {/snippet}
        Connect GitHub
      </Button>
    </div>
  {:else}
    <ProjectGithubSettingsConnected
      {repos}
      bind:selectedRepo
      {reposLoading}
      {saving}
      {errorMessage}
      canSave={isDirty && !!selectedRepo && !!selectedInstallationId}
      {isDirty}
      onAddRepositories={startConnect}
      onSave={handleSave}
    />
  {/if}
</section>
