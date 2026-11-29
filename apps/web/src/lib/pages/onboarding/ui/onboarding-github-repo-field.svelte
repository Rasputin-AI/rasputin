<script lang="ts">
	import ProjectGithubRepoPicker from '$lib/pages/project/ui/project-github-repo-picker.svelte';
	import { GithubLogo } from '$lib/shared/github';
	import type { GithubInstallationRepo } from '~core/data-types';

	interface Props {
		repos: GithubInstallationRepo[];
		value: string | null;
		loading: boolean;
		disabled: boolean;
		onAddRepositories: () => void;
	}

	let { repos, value = $bindable(), loading, disabled, onAddRepositories }: Props = $props();
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-start gap-3">
		<GithubLogo class="size-6 mt-1" />
		<div>
			<p class="font-medium text-foreground-default">GitHub repository</p>
			<p class="text-sm text-foreground-lighter">Choose the repository for this project.</p>
		</div>
	</div>
	<ProjectGithubRepoPicker
		{repos}
		bind:value
		{loading}
		{disabled}
		{onAddRepositories}
	/>
</div>
