<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, Input } from '~ui/lib/components';
	import { getOnboardingStepUrl, ONBOARDING_STEP } from '../lib';

	let name = $state('');
	let error = $state<string | null>(null);

	const continueToIntegrations = async (event: SubmitEvent) => {
		event.preventDefault();

		const projectName = name.trim();
		if (!projectName) {
			error = 'Project name is required.';
			return;
		}

		await goto(getOnboardingStepUrl(ONBOARDING_STEP.projectIntegrations, projectName));
	};
</script>

<form class="flex w-full max-w-xl flex-col gap-8" onsubmit={continueToIntegrations} novalidate>
	<div class="flex flex-col gap-2">
		<p class="text-sm text-foreground-lighter">Step 3 of 4</p>
		<h1 class="text-2xl font-medium text-foreground-default">Name your first project</h1>
		<p class="text-foreground-light">This is the service Rasputin will monitor.</p>
	</div>

	<Input
		label="Project name"
		name="project-name"
		placeholder="e.g. API Service"
		bind:value={name}
		error={error ?? undefined}
		autocomplete="off"
	/>

	<Button class="ml-auto w-fit" primary type="submit">Continue</Button>
</form>
