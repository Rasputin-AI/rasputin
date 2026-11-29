<script lang="ts">
	import { Button } from '~ui/lib/components';
	import { formatSessionRemaining } from '../lib';

	interface Props {
		seenBySdk: boolean;
		receivedCount: number;
		requestedCount: number;
		expiresAt: Date;
		cancelling: boolean;
		onCancel: () => void;
	}

	let { seenBySdk, receivedCount, requestedCount, expiresAt, cancelling, onCancel }: Props =
		$props();

	const progress = $derived(
		requestedCount <= 0 ? 0 : Math.min(100, (receivedCount / requestedCount) * 100),
	);

	const title = $derived(
		seenBySdk
			? `Capturing ${receivedCount}/${requestedCount}`
			: 'Waiting for your server to see this',
	);
</script>

<div class="mb-5 rounded-md border border-pill-info-border bg-pill-info-bg px-3 py-2.5">
	<div class="flex items-center justify-between gap-3">
		<div class="min-w-0">
			<p class="flex items-center gap-2 text-sm font-medium text-pill-info-fg">
				<span
					class="size-1.5 shrink-0 animate-pulse rounded-full bg-pill-info-fg motion-reduce:animate-none"
				></span>
				{title}
			</p>
			<p class="mt-0.5 text-xs text-foreground-light">{formatSessionRemaining(expiresAt)}</p>
		</div>
		<Button sm onclick={onCancel} disabled={cancelling}>Cancel</Button>
	</div>
	{#if seenBySdk}
		<div class="mt-2 h-1 overflow-hidden rounded-full bg-background-default/70">
			<div class="h-full rounded-full bg-pill-info-fg" style:width="{progress}%"></div>
		</div>
	{/if}
</div>
