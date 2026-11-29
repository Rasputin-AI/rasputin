<script lang="ts">
	import { JsonErrorModal } from '$lib/shared/modals';
	import { jsonErrorMessage } from '~core/lib/json-error-message';
	import { EyeSvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Tooltip } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { getGroupResolutionDisplay, isNoiseErrorGroup, statusPillClass } from '../lib';
	import type { ErrorGroupActionsProps } from '../lib/error-group-actions-props';
	import ErrorGroupActions from './error-group-actions.svelte';

	let {
		group,
		launching = false,
		onLaunchInvestigation,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
		onMarkAsNoiseSuccess,
	}: ErrorGroupActionsProps = $props();

	const jsonError = $derived(jsonErrorMessage(group.message));
	const status = $derived(
		isNoiseErrorGroup(group)
			? {
					label: 'Marked as noise',
					pillClass: 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg',
					tooltip: null as string | null,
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

<header class="space-y-3">
	<div class="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
		{#if group.headline}
			<h1 class="min-w-0 text-2xl font-medium tracking-tight text-foreground-default">
				{group.headline}
			</h1>
		{/if}
		<div class="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
			{#if status.tooltip}
				<Tooltip content={status.tooltip}>{@render statusPill()}</Tooltip>
			{:else}
				{@render statusPill()}
			{/if}
			<ErrorGroupActions
				{group}
				{launching}
				{onLaunchInvestigation}
				{onManualResolveSuccess}
				{onPendingResolutionSuccess}
				{onMarkAsNoiseSuccess}
			/>
		</div>
	</div>

	<dl class="space-y-0.5">
		<dt class="text-xs text-foreground-lighter mb-2">Error message</dt>
		<dd>
			{#if jsonError}
				<div class="flex items-center gap-2 rounded-md border border-border-default bg-background-alternative px-3 py-2">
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
				</div>
			{:else}
				<p class="text-sm leading-relaxed text-foreground-default">{group.message}</p>
			{/if}
		</dd>
	</dl>
</header>
