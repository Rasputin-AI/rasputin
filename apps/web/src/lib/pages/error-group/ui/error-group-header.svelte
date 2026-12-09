<script lang="ts">
	import { JsonErrorModal } from '$lib/shared/modals';
	import { jsonErrorMessage } from '~core/lib/json-error-message';
	import { EyeSvg, LoadingSpinnerSvg, PlayBugSvg } from '~ui/lib/assets';
	import { Button, Tooltip } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { getGroupResolutionDisplay, isNoiseErrorGroup } from '../lib';
	import type { ErrorGroupActionsProps } from '../lib/error-group-actions-props';
	import { statusPillClass } from '../lib/format-error-group-header';
	import ErrorGroupActions from './error-group-actions.svelte';
	import ErrorGroupOccurrenceBadges from './error-group-occurrence-badges.svelte';

	interface Props extends ErrorGroupActionsProps {
		onViewExecutions?: () => void;
	}

	let { group, onViewExecutions, ...actions }: Props = $props();

	const jsonError = $derived(jsonErrorMessage(group.message));
	const status = $derived(
		isNoiseErrorGroup(group)
			? {
					label: 'Marked as noise',
					pillClass: 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg',
					tooltip: null,
					spinning: false,
				}
			: getGroupResolutionDisplay(
					group.resolution_state,
					group.resolved_via,
					group.pending_resolution_type,
				),
	);

	const openJsonModal = () => {
		if (!jsonError) return;
		modals.show({
			title: 'Error',
			className: '!max-w-2xl',
			component: JsonErrorModal,
			componentProps: { pretty: jsonError.pretty },
		});
	};
</script>

{#snippet statusPill()}
	<span class="{statusPillClass} {status.pillClass}">
		{#if status.spinning}
			<LoadingSpinnerSvg class="size-3 shrink-0" />
		{/if}
		{status.label}
	</span>
{/snippet}

<header class="space-y-4 border-b border-border-default pb-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<h1 class="min-w-0 text-2xl font-medium tracking-tight text-foreground-default wrap-anywhere">
			{group.headline || (jsonError ? group.error_type : group.message)}
		</h1>
		<div class="ml-auto flex flex-wrap items-center gap-2">
			{#if status.tooltip}
				<Tooltip content={status.tooltip}>{@render statusPill()}</Tooltip>
			{:else}
				{@render statusPill()}
			{/if}
			<ErrorGroupActions {group} {...actions} />
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		{#if onViewExecutions}
			<Button primary sm onclick={onViewExecutions}>
				{#snippet icon()}
					<PlayBugSvg class="size-3.5" />
				{/snippet}
				View execution
			</Button>
		{/if}
		<ErrorGroupOccurrenceBadges lastSeenAt={group.last_seen_at} occurrenceCount={group.occurrence_count} />
	</div>

	{#if jsonError}
		<dl class="space-y-2">
			<dt class="text-xs text-foreground-lighter">Error message</dt>
			<dd class="flex items-center gap-2 rounded-md border border-border-default bg-background-alternative px-3 py-2">
				<code class="min-w-0 flex-1 truncate font-mono text-xs text-foreground-light">
					{jsonError.compact}
				</code>
				<button
					type="button"
					class="shrink-0 cursor-pointer text-foreground-lighter transition-colors hover:text-foreground-default"
					aria-label="View full error"
					onclick={openJsonModal}
				>
					<EyeSvg class="size-4" />
				</button>
			</dd>
		</dl>
	{/if}
</header>
