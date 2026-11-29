<script lang="ts">
	import { getGroupResolutionDisplay, statusPillClass } from '$lib/pages/error-group/lib';
	import type { ErrorGroupListItemSchema } from '~core/data-types';
	import { Tooltip } from '~ui/lib/components';
	import { formatRelativeCompactTime } from '~utils/date';

	interface Props {
		error: ErrorGroupListItemSchema;
	}

	let { error }: Props = $props();

	const title = $derived(error.headline ?? error.message);
	const status = $derived(
		error.classification === 'noise'
			? {
					label: 'Marked as noise',
					pillClass: 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg',
					tooltip: null,
				}
			: getGroupResolutionDisplay(
					error.resolution_state,
					error.resolved_via,
					error.pending_resolution_type,
				),
	);
</script>

<tr
	class="cursor-pointer hover:[&>td]:bg-background-alternative/50"
>
	<td class="py-2.5 pl-3 align-middle">
		<p class="truncate text-sm text-foreground-default">{title}</p>
	</td>
	<td class="px-4 py-2.5 align-middle">
		{#if status.tooltip}
			<Tooltip content={status.tooltip}>
				<span class="{statusPillClass} {status.pillClass}">{status.label}</span>
			</Tooltip>
		{:else}
			<span class="{statusPillClass} {status.pillClass}">{status.label}</span>
		{/if}
	</td>
	<td
		class="py-2.5 pr-3 pl-4 text-right align-middle text-sm tabular-nums text-foreground-lighter"
	>
		{formatRelativeCompactTime(error.created_at)}
	</td>
</tr>
