<script lang="ts">
	import { GitPullRequestSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import type { InvestigationPullRequest } from '../lib/investigation-pull-request.svelte';

	let { pullRequest, disabled }: { pullRequest: InvestigationPullRequest; disabled: boolean } =
		$props();
</script>

{#if pullRequest.available}
	<Button
		sm
		pill
		{disabled}
		loading={pullRequest.state.publishing}
		onclick={pullRequest.publish}
		title={disabled ? 'Available when the agent is idle and you are viewing the latest changes' : undefined}
	>
		{pullRequest.prNumber ? 'Update PR' : 'Create PR'}
		{#snippet icon()}
			<GitPullRequestSvg class="size-3.5" />
		{/snippet}
	</Button>
{/if}

{#if pullRequest.prUrl}
	<a
		href={pullRequest.prUrl}
		target="_blank"
		rel="noopener noreferrer"
		class="inline-flex items-center gap-2 rounded-pill border border-border-button-default bg-button-default px-2.5 py-1 text-xs font-medium text-foreground-default transition-colors hover:border-border-button-hover"
	>
		<GitPullRequestSvg class="size-3.5" />
		PR #{pullRequest.prNumber}
	</a>
{/if}

{#if pullRequest.state.error}
	<p class="basis-full text-xs text-error" role="alert">{pullRequest.state.error}</p>
{/if}
