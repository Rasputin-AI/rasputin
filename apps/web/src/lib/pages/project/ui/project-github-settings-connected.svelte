<script lang="ts">
	import type { GithubInstallationRepo } from '~core/data-types';
	import { Button } from '~ui/lib/components';
	import { ProjectGithubRepoPicker } from '.';

	interface Props {
		repos: GithubInstallationRepo[];
		selectedRepo?: string | null;
		reposLoading?: boolean;
		saving?: boolean;
		errorMessage?: string | null;
		canSave?: boolean;
		isDirty?: boolean;
		onAddRepositories: () => void;
		onSave: () => void;
	}

	let {
		repos,
		selectedRepo = $bindable(null),
		reposLoading = false,
		saving = false,
		errorMessage = null,
		canSave = false,
		isDirty = false,
		onAddRepositories,
		onSave,
	}: Props = $props();
</script>

<div class="flex w-fit flex-col gap-4 pl-12">
	<ProjectGithubRepoPicker
		{repos}
		bind:value={selectedRepo}
		loading={reposLoading}
		disabled={reposLoading || !!errorMessage}
		{onAddRepositories}
	/>
</div>

{#if selectedRepo && isDirty}
	<Button class="w-fit ml-12" sm primary onclick={onSave} loading={saving} disabled={!canSave}>
		Save
	</Button>
{/if}

{#if errorMessage}
	<p class="pl-12 text-xs text-error">{errorMessage}</p>
{/if}
