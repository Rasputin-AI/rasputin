<script lang="ts">
	import { projectContext } from '$lib/shared/stores';
	import type { ExecutionRecordingListItem } from '~core/data-types';
	import { buildGithubCommitUrl } from '~core/lib/build-github-pr-url';
	import { formatCompactDateTime } from '~utils/date';
	import { formatRecordingDuration, formatRecordingStatus } from '../lib';

	interface Props {
		recording: ExecutionRecordingListItem;
		onclick: () => void;
	}

	let { recording, onclick }: Props = $props();
	const failed = $derived(recording.outcome === 'error');
	const recordedAt = $derived(formatCompactDateTime(recording.created_at));
	const recordedAtTitle = $derived(new Date(recording.created_at).toLocaleString());
	const releaseLabel = $derived(recording.release.trim().slice(0, 7));
	const githubUrl = $derived(
		buildGithubCommitUrl($projectContext.githubRepoFullName, recording.release),
	);
</script>

<tr class="cursor-pointer hover:[&>td]:bg-background-alternative/50" onclick={onclick}>
	<td
		class="py-2.5 pl-4 pr-6 align-middle text-sm tabular-nums text-foreground-default"
		title={recordedAtTitle}
	>
		{recordedAt}
	</td>
	<td class="px-6 py-2.5 align-middle font-mono text-sm text-foreground-default">
		{#if githubUrl}
			<a
				href={githubUrl}
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex items-center gap-1 text-xs font-medium text-foreground-light transition-colors hover:text-foreground-default"
				title={recording.release}
				onclick={(event) => event.stopPropagation()}
			>
				<span
					aria-hidden="true"
					class="h-3 w-3 shrink-0 bg-current"
					style:mask="url('/logos/github-logo-inline-white.svg') center / contain no-repeat"
				></span>
				{releaseLabel}
			</a>
		{:else}
			<span title={recording.release}>{releaseLabel}</span>
		{/if}
	</td>
	<td
		class={[
			'px-6 py-2.5 text-right align-middle text-sm tabular-nums',
			failed ? 'text-error' : 'text-foreground-default',
		]}
	>
		{formatRecordingStatus(recording)}
	</td>
	<td class="py-2.5 pr-4 pl-6 text-right align-middle text-sm tabular-nums text-foreground-lighter">
		{formatRecordingDuration(recording.duration_ms)}
	</td>
</tr>
