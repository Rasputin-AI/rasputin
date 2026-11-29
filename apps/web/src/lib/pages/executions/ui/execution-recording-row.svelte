<script lang="ts">
	import type { ExecutionRecordingListItem } from '~core/data-types';
	import { formatRelativeCompactTime } from '~utils/date';
	import { formatRecordingDuration, formatRecordingStatus, formatRecordingType } from '../lib';

	interface Props {
		recording: ExecutionRecordingListItem;
		onclick: () => void;
	}

	let { recording, onclick }: Props = $props();
	const failed = $derived(recording.outcome === 'error');
</script>

<tr
	class="cursor-pointer hover:[&>td]:bg-background-alternative/50"
	onclick={onclick}
>
	<td class="py-2.5 pl-3 align-middle">
		<span
			class={[
				'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
				failed
					? 'border-pill-error-border bg-pill-error-bg text-pill-error-fg'
					: 'border-pill-success-border bg-pill-success-bg text-pill-success-fg',
			]}
		>
			{failed ? 'Error' : 'Success'}
		</span>
	</td>
	<td class="px-4 py-2.5 align-middle text-sm text-foreground-default">
		{formatRecordingType(recording)}
	</td>
	<td class="px-4 py-2.5 align-middle text-sm tabular-nums text-foreground-default">
		{formatRecordingStatus(recording)}
	</td>
	<td class="px-4 py-2.5 align-middle text-sm tabular-nums text-foreground-lighter">
		{formatRecordingDuration(recording.duration_ms)}
	</td>
	<td class="py-2.5 pr-3 pl-4 text-right align-middle text-sm tabular-nums text-foreground-lighter">
		{formatRelativeCompactTime(recording.created_at)}
	</td>
</tr>
