<script lang="ts">
	import type { Snippet } from 'svelte';
	import { throwLineForOpenSource } from '~core/lib/runtime-replay';
	import type { replayDebuggerView } from '../lib/replay-debugger-view';
	import RuntimeReplayCallsDrawer from './runtime-replay-calls-drawer.svelte';
	import RuntimeReplayKeys from './runtime-replay-keys.svelte';
	import RuntimeReplaySidePanel from './runtime-replay-side-panel.svelte';
	import RuntimeReplaySource from './runtime-replay-source.svelte';
	import RuntimeReplaySplit from './runtime-replay-split.svelte';
	import RuntimeReplayTopBar from './runtime-replay-top-bar.svelte';

	type View = ReturnType<typeof replayDebuggerView>;

	interface Props {
		view: View;
		captureOpen: boolean;
		drawerOpen: boolean;
		onClose?: () => void;
		onOpenCapture: () => void;
		onOpenCalls: () => void;
		onCloseDrawer: () => void;
		followSelectedLine: boolean;
		onSelectLine: (line: number) => void;
		onEnterCall: (key: string) => void;
		onSelectChild: (key: string) => void;
		onSelectAncestor: (key: string) => void;
		onSelectDrawerCall: (key: string) => void;
		capturePanel: Snippet;
	}

	let {
		view,
		captureOpen,
		drawerOpen,
		onClose,
		onOpenCapture,
		onOpenCalls,
		onCloseDrawer,
		followSelectedLine,
		onSelectLine,
		onEnterCall,
		onSelectChild,
		onSelectAncestor,
		onSelectDrawerCall,
		capturePanel,
	}: Props = $props();
</script>

<RuntimeReplayTopBar
	header={view.header}
	detailsUnavailable={view.health.detailsUnavailable}
	{captureOpen}
	{onOpenCapture}
	{onOpenCalls}
	{onClose}
	{capturePanel}
/>
<div class="relative min-h-0 flex-1 overflow-hidden">
	<RuntimeReplaySplit>
		<RuntimeReplaySource
			call={view.resolved.currentInvocation}
			activePath={view.resolved.sourcePath}
			lines={view.navContext.sourceLines}
			loading={view.sourceLoading}
			reason={view.sourceReason}
			selectedLine={view.resolved.cursor?.line ?? null}
			throwLine={throwLineForOpenSource(view.tree.throwSite, view.resolved.sourcePath)}
			markedLines={view.resolved.markedLines}
			{followSelectedLine}
			{onSelectLine}
		/>
		{#snippet side()}
			<RuntimeReplaySidePanel
				ancestors={view.navigator.ancestors}
				childRows={view.navigator.children}
				call={view.selectedCall}
				executionInput={view.executionInput}
				callOutcome={view.callOutcome}
				suppressedCopy={view.suppressedCopy}
				inspectedChildKey={view.inspectedChildKey}
				missingDurationTooltip={view.missingDurationTooltip}
				{onSelectAncestor}
				{onSelectChild}
				onEnterChild={onEnterCall}
			/>
		{/snippet}
	</RuntimeReplaySplit>
	<RuntimeReplayCallsDrawer
		roots={view.tree.roots}
		open={drawerOpen}
		selectedKey={view.resolved.currentInvocation?.key ?? null}
		onSelect={onSelectDrawerCall}
		onClose={onCloseDrawer}
	/>
</div>
<RuntimeReplayKeys />
