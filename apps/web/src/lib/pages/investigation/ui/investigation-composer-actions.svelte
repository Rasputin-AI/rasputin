<script lang="ts">
	import { CodeSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import type { InvestigationChanges } from '../lib/investigation-changes.svelte';
	import type { InvestigationPullRequest } from '../lib/investigation-pull-request.svelte';
	import InvestigationPullRequestActions from './investigation-pull-request.svelte';

	interface Props {
		changes: InvestigationChanges;
		pullRequest: InvestigationPullRequest;
		busy: boolean;
		changesOpen: boolean;
		onToggleChanges: () => void;
	}

	let { changes, pullRequest, busy, changesOpen, onToggleChanges }: Props = $props();

	const showChanges = $derived(changes.hasChanges || !!changes.state.error);
	const showActions = $derived(showChanges || pullRequest.available || !!pullRequest.prUrl);
</script>

{#if showActions}
	<div class="flex flex-wrap items-center gap-2">
		{#if showChanges}
			<Button sm pill aria-expanded={changesOpen} onclick={onToggleChanges}>
				<CodeSvg class="size-3.5" />
				Changes
				{#if changes.hasChanges}
					<span class="text-pill-success-fg">+{changes.additions.toLocaleString()}</span>
					<span class="text-error">−{changes.deletions.toLocaleString()}</span>
				{/if}
			</Button>
		{/if}
		<InvestigationPullRequestActions {pullRequest} disabled={busy || changes.state.loading} />
	</div>
{/if}
