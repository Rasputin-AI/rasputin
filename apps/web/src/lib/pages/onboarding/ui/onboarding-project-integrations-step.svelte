<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { fetchGithubRepos } from '$lib/pages/project/lib';
	import { startGithubConnect } from '$lib/shared/github';
	import { ShowProjectApiKeyModal } from '$lib/shared/modals';
	import { orgIntegrations } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import type { GithubInstallationRepo } from '~core/data-types';
	import { Button } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { completeOnboarding, getOnboardingStepUrl, ONBOARDING_STEP } from '../lib';
	import OnboardingAlertChannelField from './onboarding-alert-channel-field.svelte';
	import OnboardingGithubRepoField from './onboarding-github-repo-field.svelte';

	interface Props {
		projectName: string;
	}

	let { projectName }: Props = $props();

	let repos = $state<GithubInstallationRepo[]>([]);
	let selectedRepo = $state<string | null>(null);
	let discordChannelId = $state<string>('');
	let slackChannelId = $state<string>('');
	let loadingRepos = $state<boolean>(true);
	let connectingGithub = $state<boolean>(false);
	let submitting = $state<boolean>(false);
	let error = $state<string | null>(null);

	const selectedInstallationId = $derived(
		repos.find((repo) => repo.full_name === selectedRepo)?.github_installation_id ?? null,
	);
	const returnTo = $derived(getOnboardingStepUrl(ONBOARDING_STEP.projectIntegrations, projectName));
	const discordConnected = $derived(
		$orgIntegrations.summary.data?.discord.connected ??
			$orgIntegrations.details.data?.discord?.connected ??
			false,
	);
	const slackConnected = $derived(
		$orgIntegrations.summary.data?.slack.connected ??
			$orgIntegrations.details.data?.slack?.connected ??
			false,
	);

	const loadRepos = async () => {
		loadingRepos = true;
		const result = await fetchGithubRepos();
		repos = result.repos;
		error = result.errorMessage ?? null;
		loadingRepos = false;
	};

	const addGithubRepositories = async () => {
		if (connectingGithub) return;
		connectingGithub = true;
		try {
			await startGithubConnect(returnTo);
		} finally {
			connectingGithub = false;
		}
	};

	const finishOnboarding = async (event: SubmitEvent) => {
		event.preventDefault();
		error = null;

		submitting = true;
		try {
			const result = await completeOnboarding({
				name: projectName,
				githubInstallationId: selectedInstallationId,
				githubRepoFullName: selectedRepo,
				discordChannelId: discordConnected ? discordChannelId.trim() : '',
				slackChannelId: slackConnected ? slackChannelId.trim() : '',
			});

			if (!result.success) {
				error = result.errorMessage;
				return;
			}

			await goto(ROUTES.web.dashboard.root);
			modals.show({
				title: 'Save your API key',
				ignoreClickOutside: true,
				component: ShowProjectApiKeyModal,
				componentProps: { project: result.project, apiKey: result.apiKey, dsn: result.dsn },
			});
		} finally {
			submitting = false;
		}
	};

	onMount(() => {
		void loadRepos();
	});
</script>

<form class="flex w-full max-w-xl flex-col gap-8" onsubmit={finishOnboarding} novalidate>
	<div class="flex flex-col gap-2">
		<p class="text-sm text-foreground-lighter">Step 4 of 4</p>
		<h1 class="text-2xl font-medium text-foreground-default">Configure {projectName}</h1>
		<p class="text-foreground-light">Choose the GitHub repository Rasputin should follow. Alert channels can be set now or later.</p>
	</div>

	<div class="flex flex-col gap-6">
		<OnboardingGithubRepoField
			{repos}
			bind:value={selectedRepo}
			loading={loadingRepos}
			disabled={loadingRepos || submitting}
			onAddRepositories={addGithubRepositories}
		/>

		{#if discordConnected}
			<OnboardingAlertChannelField
				title="Discord channel"
				description="Optional. Alerts for this project will be sent here."
				logoSrc="/logos/discord-logo.svg"
				label="Channel ID"
				name="discord-channel-id"
				placeholder="e.g. 1234567890123456789"
				hint="Right-click a channel in Discord and copy its ID. Enable Developer Mode if needed."
				bind:value={discordChannelId}
				disabled={submitting}
			/>
		{/if}

		{#if slackConnected}
			<OnboardingAlertChannelField
				title="Slack channel"
				description="Optional. Alerts for this project will be sent here."
				logoSrc="/logos/slack-logo.svg"
				label="Channel ID"
				name="slack-channel-id"
				placeholder="e.g. C0123456789"
				hint="Open the channel, click the channel name, then copy the Channel ID. Invite the Rasputin bot to private channels."
				bind:value={slackChannelId}
				disabled={submitting}
			/>
		{/if}
	</div>

	{#if error}<p class="text-sm text-error">{error}</p>{/if}
	<Button class="ml-auto w-fit" primary type="submit" loading={submitting}>Finish setup</Button>
</form>
