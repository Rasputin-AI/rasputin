<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Stack2Svg, XSvg } from '~ui/lib/assets';
	import type { RuntimeReplayHeader } from '../lib/format-runtime-replay-header';
	import RuntimeReplayCaptureButton from './runtime-replay-capture-button.svelte';

	interface Props {
		header: RuntimeReplayHeader;
		detailsUnavailable: boolean;
		captureOpen: boolean;
		onOpenCapture: () => void;
		onOpenCalls: () => void;
		onClose?: () => void;
		capturePanel: Snippet;
	}

	let {
		header,
		detailsUnavailable,
		captureOpen,
		onOpenCapture,
		onOpenCalls,
		onClose,
		capturePanel,
	}: Props = $props();

	const statusTone = $derived(
		header.status == null
			? null
			: header.status >= 500
				? 'border-pill-error-border bg-pill-error-bg text-pill-error-fg'
				: header.status >= 400
					? 'border-pill-warning-border bg-pill-warning-bg text-pill-warning-fg'
					: 'border-border-default bg-background-surface-100 text-foreground-lighter',
	);

	const headerActionClass =
		'rounded-sm border border-border-default bg-background-surface-100 text-xs text-foreground-lighter hover:border-border-strong hover:text-foreground-default';
</script>

<header
	class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-default bg-background-default px-4 py-2.5"
>
	<div class="flex min-w-0 items-center gap-2.5">
		{#if header.kind === 'http'}
			<span
				class="rounded bg-background-surface-100 px-1.5 py-0.5 font-mono text-xs font-medium text-foreground-default"
			>
				{header.method}
			</span>
			<span class="truncate font-mono text-[13px] text-foreground-default">{header.route}</span>
		{:else}
			<span
				class="rounded bg-background-surface-100 px-1.5 py-0.5 font-mono text-[11px] tracking-wide text-foreground-lighter uppercase"
			>
				{header.kindLabel}
			</span>
			<span class="truncate font-mono text-[13px] text-foreground-default">
				{header.executionName ?? header.kindLabel}
			</span>
		{/if}
		{#if header.status != null && statusTone}
			<span class={['rounded border px-1.5 py-0.5 font-mono text-xs tabular-nums', statusTone]}>
				{header.status}
			</span>
		{/if}
		{#if header.durationLabel}
			<span class="font-mono text-xs tabular-nums text-foreground-lighter">{header.durationLabel}</span>
		{/if}
	</div>

	<div class="ml-auto flex shrink-0 items-center gap-1.5">
		<RuntimeReplayCaptureButton
			{detailsUnavailable}
			buttonClass={headerActionClass}
			open={captureOpen}
			onOpen={onOpenCapture}
		>
			{@render capturePanel()}
		</RuntimeReplayCaptureButton>
		<button
			type="button"
			tabindex="-1"
			class={['px-2 py-1 flex items-center gap-1.5', headerActionClass]}
			onclick={onOpenCalls}
		>
			<Stack2Svg />
			Calls
		</button>
		{#if onClose}
			<button
				type="button"
				tabindex="-1"
				class={['p-1.5', headerActionClass]}
				aria-label="Close debugger"
				onclick={onClose}
			>
				<XSvg class="size-3.5" />
			</button>
		{/if}
	</div>
</header>
