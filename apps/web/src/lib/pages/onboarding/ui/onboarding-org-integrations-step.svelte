<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { startDiscordConnect } from '$lib/shared/discord';
	import { GithubLogo, startGithubConnect } from '$lib/shared/github';
	import { startSlackConnect } from '$lib/shared/slack';
	import { orgIntegrations } from '$lib/shared/stores';
	import { runtimePublicFeatures } from '~core/origin/runtime-origins';
	import { Button } from '~ui/lib/components';
	import { getOnboardingStepUrl, ONBOARDING_STEP } from '../lib';
	import { onboardingAlertChannelCopy } from '../lib/onboarding-alert-channel-copy';
	import OnboardingOrgIntegrationRow from './onboarding-org-integration-row.svelte';

	let connectingGithub = $state(false);
	let connectingDiscord = $state(false);
	let connectingSlack = $state(false);

	const returnTo = getOnboardingStepUrl(ONBOARDING_STEP.integrations);
	const githubConnected = $derived($orgIntegrations.details.data?.github?.connected ?? false);
	const discordConnected = $derived($orgIntegrations.details.data?.discord?.connected ?? false);
	const slackConnected = $derived($orgIntegrations.details.data?.slack?.connected ?? false);

	const introCopy = $derived(
		[
			'Connect GitHub so Rasputin can investigate errors.',
			onboardingAlertChannelCopy(runtimePublicFeatures),
		]
			.filter(Boolean)
			.join(' '),
	);

	const canContinue = $derived(githubConnected);

	const connectGithub = async () => {
		if (connectingGithub) return;
		connectingGithub = true;
		try {
			await startGithubConnect(returnTo);
		} finally {
			connectingGithub = false;
		}
	};

	const connectDiscord = async () => {
		if (connectingDiscord) return;
		connectingDiscord = true;
		try {
			await startDiscordConnect(returnTo);
		} finally {
			connectingDiscord = false;
		}
	};

	const connectSlack = async () => {
		if (connectingSlack) return;
		connectingSlack = true;
		try {
			await startSlackConnect(returnTo);
		} finally {
			connectingSlack = false;
		}
	};

	const continueToProject = () => {
		if (!canContinue) return;
		return goto(getOnboardingStepUrl(ONBOARDING_STEP.project));
	};

	const handleKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.repeat || !canContinue) return;
		event.preventDefault();
		void continueToProject();
	};

	onMount(() => {
		void orgIntegrations.loadDetails();
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex w-full max-w-xl flex-col gap-8">
	<div class="flex flex-col gap-2">
		<p class="text-sm text-foreground-lighter">Step 2 of 4</p>
		<h1 class="text-2xl font-medium text-foreground-default">Connect your integrations</h1>
		<p class="text-foreground-light">{introCopy}</p>
	</div>

	<div class="flex flex-col gap-4">
		<OnboardingOrgIntegrationRow
			title="GitHub"
			subtitle={githubConnected ? 'Connected' : 'Connect a GitHub account or organization'}
			connected={githubConnected}
			connecting={connectingGithub}
			disabled={$orgIntegrations.details.loading || githubConnected}
			onclick={connectGithub}
		>
			{#snippet icon()}
				<GithubLogo class="size-6 mt-1" />
			{/snippet}
		</OnboardingOrgIntegrationRow>

		{#if runtimePublicFeatures.discord}
			<OnboardingOrgIntegrationRow
				title="Discord"
				subtitle={discordConnected ? 'Connected' : 'Connect a Discord server for alerts'}
				connected={discordConnected}
				connecting={connectingDiscord}
				disabled={$orgIntegrations.details.loading || discordConnected}
				optional
				onclick={connectDiscord}
			>
				{#snippet icon()}
					<img src="/logos/discord-logo.svg" alt="" class="size-6 mt-1" aria-hidden="true" />
				{/snippet}
			</OnboardingOrgIntegrationRow>
		{/if}

		{#if runtimePublicFeatures.slack}
			<OnboardingOrgIntegrationRow
				title="Slack"
				subtitle={slackConnected ? 'Connected' : 'Connect a Slack workspace for alerts'}
				connected={slackConnected}
				connecting={connectingSlack}
				disabled={$orgIntegrations.details.loading || slackConnected}
				optional
				bordered={false}
				onclick={connectSlack}
			>
				{#snippet icon()}
					<img src="/logos/slack-logo.svg" alt="" class="size-6 mt-1" aria-hidden="true" />
				{/snippet}
			</OnboardingOrgIntegrationRow>
		{/if}
	</div>

	<Button class="ml-auto w-fit" primary disabled={!canContinue} onclick={continueToProject}>
		Continue
	</Button>
</div>
