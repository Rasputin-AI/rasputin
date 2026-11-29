<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { handleOrganizationIntegrationCallback } from '$lib/shared/org-integrations';
	import { orgIntegrations, user } from '$lib/shared/stores';
	import { resolveOnboardingView } from '../lib';
	import OnboardingCreateOrgStep from './onboarding-create-org-step.svelte';
	import OnboardingOrgIntegrationsStep from './onboarding-org-integrations-step.svelte';
	import OnboardingProjectIntegrationsStep from './onboarding-project-integrations-step.svelte';
	import OnboardingProjectNameStep from './onboarding-project-name-step.svelte';
	import OnboardingStepShell from './onboarding-step-shell.svelte';

	const step = $derived(page.url.searchParams.get('step'));
	const projectName = $derived(page.url.searchParams.get('projectName')?.trim() ?? '');

	const view = $derived(
		resolveOnboardingView({
			hasOrganization: Boolean($user?.organization),
			step,
			projectName,
		}),
	);

	onMount(async () => {
		if (!$user?.organization) return;

		const callback = handleOrganizationIntegrationCallback(new URL(page.url));
		if (callback) {
			if (callback.connected) orgIntegrations.resetDetails();

			void goto(callback.cleanUrl, {
				replaceState: true,
				keepFocus: true,
				noScroll: true,
			});
		}

		await orgIntegrations.loadSummary();
	});
</script>

<OnboardingStepShell stepKey={view}>
	{#if view === 'organization'}
		<OnboardingCreateOrgStep />
	{:else if view === 'project'}
		<OnboardingProjectNameStep />
	{:else if view === 'projectIntegrations'}
		<OnboardingProjectIntegrationsStep {projectName} />
	{:else}
		<OnboardingOrgIntegrationsStep />
	{/if}
</OnboardingStepShell>
