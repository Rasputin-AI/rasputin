<script lang="ts">
	import type { ExecutionTypeDetail } from '~core/data-types';
	import { PlusSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { formatExecutionTypeTitle } from '../lib';
	import { formatExecutionTypeSeenAgo } from '../lib/format-execution-type-metadata';
	import ExecutionKindPill from './execution-kind-pill.svelte';

	interface Props {
		detail: ExecutionTypeDetail;
		capturing: boolean;
		quotaExhausted?: boolean;
		onCapture: () => void;
	}

	let { detail, capturing, quotaExhausted = false, onCapture }: Props = $props();

	const lastSeen = $derived(formatExecutionTypeSeenAgo(detail.last_seen_at));
</script>

<div class="mb-6 flex items-start justify-between gap-4">
	<div class="min-w-0">
		<h1 class="min-w-0 text-2xl font-medium tracking-tight text-foreground-default">
			{formatExecutionTypeTitle(detail)}
		</h1>
		<div class="mt-2 flex flex-wrap items-center gap-2.5 text-sm text-foreground-lighter">
			<ExecutionKindPill kind={detail.kind} />
			<span>{detail.last_seen_at ? `Last seen ${lastSeen}` : lastSeen}</span>
		</div>
	</div>
	{#if !capturing}
		<Button
			sm
			primary
			class="shrink-0"
			disabled={quotaExhausted}
			title={quotaExhausted ? 'Recording quota for this period has been reached' : undefined}
			onclick={onCapture}
		>
			Capture
			{#snippet icon()}
				<PlusSvg />
			{/snippet}
		</Button>
	{/if}
</div>
