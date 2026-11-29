<script lang="ts">
	import { onMount } from 'svelte';
	import { githubSlackDiscordHeading } from '$lib/shared/integrations/github-slack-discord-heading';
	import { orgIntegrations } from '$lib/shared/stores';
	import type { IntegrationSummary } from '~core/data-types';
	import { runtimePublicFeatures } from '~core/origin/runtime-origins';
	import { Wrapper } from '~ui/lib/components';
	import OrgIntegrationsDiscordSection from './org-integrations-discord-section.svelte';
	import OrgIntegrationsGithubSection from './org-integrations-github-section.svelte';
	import OrgIntegrationsSlackSection from './org-integrations-slack-section.svelte';
	import OrgInvestigationToolsSection from './org-investigation-tools-section.svelte';

	const skeletonCount = (summary: IntegrationSummary | null | undefined): number =>
		summary?.connected && summary.count > 0 ? summary.count : 1;

	const integrationHeading = githubSlackDiscordHeading({
		slack: runtimePublicFeatures.slack,
		discord: runtimePublicFeatures.discord,
	});

	onMount(() => {
		void orgIntegrations.loadDetails();
	});
</script>

<Wrapper contained class="no-scrollbar flex h-full min-h-0 flex-col pt-12 pb-6">
	<div class="mx-auto flex w-full flex-col">
		<h1 class="pb-5 text-2xl font-medium tracking-tight text-foreground-default">Integrations</h1>

		<div class="flex flex-col gap-10">
			<section class="flex flex-col gap-4">
				<h2 class="text-lg font-medium text-foreground-default">{integrationHeading}</h2>

				<div class="flex flex-wrap justify-between gap-8">
					<OrgIntegrationsGithubSection
						loading={$orgIntegrations.details.loading}
						loadingSkeletonCount={skeletonCount($orgIntegrations.summary.data?.github)}
						status={$orgIntegrations.details.data?.github ?? null}
					/>

					{#if runtimePublicFeatures.discord}
						<OrgIntegrationsDiscordSection
							loading={$orgIntegrations.details.loading}
							loadingSkeletonCount={skeletonCount($orgIntegrations.summary.data?.discord)}
							status={$orgIntegrations.details.data?.discord ?? null}
						/>
					{/if}

					{#if runtimePublicFeatures.slack}
						<OrgIntegrationsSlackSection
							loading={$orgIntegrations.details.loading}
							loadingSkeletonCount={skeletonCount($orgIntegrations.summary.data?.slack)}
							status={$orgIntegrations.details.data?.slack ?? null}
						/>
					{/if}
				</div>
			</section>

			{#if runtimePublicFeatures.composio}
				<OrgInvestigationToolsSection />
			{/if}
		</div>
	</div>
</Wrapper>
