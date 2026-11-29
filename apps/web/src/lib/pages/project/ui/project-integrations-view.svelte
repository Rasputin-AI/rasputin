<script lang="ts">
	import { onMount } from 'svelte';
	import { githubSlackDiscordHeading } from '$lib/shared/integrations/github-slack-discord-heading';
	import { runtimePublicFeatures } from '~core/origin/runtime-origins';
	import type {
		DiscordProjectIntegrationSchema,
		GithubProjectIntegrationSchema,
		SlackProjectIntegrationSchema,
	} from '~db/schemas';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Wrapper } from '~ui/lib/components';
	import { fetchProjectIntegrations } from '../lib';
	import {
		ProjectDiscordSettings,
		ProjectGithubSettings,
		ProjectSlackSettings,
		ProjectToolkitBindings,
	} from '.';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	const integrationHeading = githubSlackDiscordHeading({
		slack: runtimePublicFeatures.slack,
		discord: runtimePublicFeatures.discord,
	});

	let loading = $state<boolean>(true);
	let errorMessage = $state<string | null>(null);
	let githubIntegration = $state<GithubProjectIntegrationSchema | null>(null);
	let discordIntegration = $state<DiscordProjectIntegrationSchema | null>(null);
	let slackIntegration = $state<SlackProjectIntegrationSchema | null>(null);

	const onGithubIntegrationUpdated = (integration: GithubProjectIntegrationSchema | null) => {
		githubIntegration = integration;
	};

	const onDiscordIntegrationUpdated = (integration: DiscordProjectIntegrationSchema | null) => {
		discordIntegration = integration;
	};

	const onSlackIntegrationUpdated = (integration: SlackProjectIntegrationSchema | null) => {
		slackIntegration = integration;
	};

	const loadIntegrations = async () => {
		const result = await fetchProjectIntegrations(projectId);
		if (result.success) {
			githubIntegration = result.githubIntegration;
			discordIntegration = result.discordIntegration;
			slackIntegration = result.slackIntegration;
			errorMessage = null;
		} else {
			errorMessage = result.errorMessage ?? 'Failed to fetch API keys';
		}
	};

	onMount(async () => {
		try {
			await loadIntegrations();
		} finally {
			loading = false;
		}
	});
</script>

<Wrapper contained class="no-scrollbar flex h-full min-h-0 flex-col pt-12 pb-6">
	<h1 class="pb-5 text-2xl font-medium tracking-tight text-foreground-default">Integrations</h1>

	{#if loading}
		<div class="flex items-center gap-2 text-sm text-foreground-light">
			<LoadingSpinnerSvg />
			<span>Loading integrations…</span>
		</div>
	{:else if errorMessage}
		<div
			class="rounded-lg border border-border-default bg-background-surface-100 px-4 py-8 text-sm text-error"
		>
			{errorMessage}
		</div>
	{:else}
		<div class="flex flex-col gap-10">
			<section class="flex flex-col gap-4">
				<h2 class="text-lg font-medium text-foreground-default">{integrationHeading}</h2>

				<div class="grid grid-cols-2 gap-3 md:grid-cols-1">
					<ProjectGithubSettings {projectId} {githubIntegration} {onGithubIntegrationUpdated} />

					{#if runtimePublicFeatures.discord}
						<ProjectDiscordSettings
							{projectId}
							{discordIntegration}
							{onDiscordIntegrationUpdated}
						/>
					{/if}

					{#if runtimePublicFeatures.slack}
						<ProjectSlackSettings {projectId} {slackIntegration} {onSlackIntegrationUpdated} />
					{/if}
				</div>
			</section>

			{#if runtimePublicFeatures.composio}
				<ProjectToolkitBindings {projectId} />
			{/if}
		</div>
	{/if}
</Wrapper>
