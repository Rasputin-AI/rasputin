<script lang="ts">
	import { buildRuntimeReplayTree } from '~core/lib/runtime-replay';
	import type { RuntimeExecutionState } from '~db/schemas';
	import {
		applyFocusedReplayKey,
		emptyReplayNav,
		enterReplayFrame,
		openReplayFrame,
		type ReplayNavState,
		type ReplaySourceCacheEntry,
		type ReplaySourceLoader,
		selectReplayChild,
		selectReplayLine,
		shouldFetchReplaySource,
	} from '../lib';
	import { replayDebuggerView } from '../lib/replay-debugger-view';
	import RuntimeReplayCaptureDetails from './runtime-replay-capture-details.svelte';
	import RuntimeReplayFloatingPanel from './runtime-replay-floating-panel.svelte';
	import RuntimeReplayShell from './runtime-replay-shell.svelte';

	interface Props {
		runtimeState: RuntimeExecutionState;
		loadSource: ReplaySourceLoader;
		panelEl?: HTMLElement | undefined;
		onClose?: () => void;
	}

	let { runtimeState, loadSource, panelEl, onClose }: Props = $props();

	let rootEl = $state<HTMLElement | undefined>(undefined);
	let nav = $state<ReplayNavState>(emptyReplayNav());
	let sourceCache = $state.raw<Record<string, ReplaySourceCacheEntry>>({});
	let captureOpen = $state(false);
	let drawerOpen = $state(false);
	let followSelectedLine = $state(true);

	const sourceInflight = new Set<string>();
	const tree = $derived(buildRuntimeReplayTree(runtimeState));

	const view = $derived(replayDebuggerView({ runtimeState, nav, sourceCache, tree }));

	$effect(() => {
		for (const request of view.sourceRequests) {
			if (!request) continue;
			if (!shouldFetchReplaySource(request, sourceCache, sourceInflight)) continue;
			sourceInflight.add(request.cacheKey);
			void loadSource(request)
				.then((response) => {
					if (sourceCache[request.cacheKey] !== undefined) return;
					sourceCache = { ...sourceCache, [request.cacheKey]: response };
				})
				.finally(() => {
					sourceInflight.delete(request.cacheKey);
				});
		}
	});

	const selectFrame = (key: string, resetHistory = false) => {
		followSelectedLine = true;
		const next = openReplayFrame(view.tree, nav, key);
		nav = resetHistory ? { ...next, history: [] } : next;
		drawerOpen = false;
	};

	const selectChild = (key: string) => {
		followSelectedLine = true;
		nav = selectReplayChild(view.tree, nav, key, view.navContext);
	};

	const enterFrame = (key: string) => {
		followSelectedLine = true;
		nav = enterReplayFrame(view.tree, nav, key, view.navContext);
		drawerOpen = false;
	};

	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') {
			if (captureOpen) captureOpen = false;
			else if (drawerOpen) drawerOpen = false;
			else onClose?.();
			event.preventDefault();
			return;
		}
		if (captureOpen) return;
		const next = applyFocusedReplayKey(event, panelEl ?? rootEl, view.tree, nav, view.navContext);
		if (next) {
			followSelectedLine = true;
			nav = next;
		}
	};

	const onPanelPointerDown = (event: PointerEvent) => {
		if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
		(panelEl ?? rootEl)?.focus({ preventScroll: true });
	};
</script>

<svelte:window onkeydown={onKeydown} />

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={rootEl}
	class={['flex h-full min-h-0 flex-col outline-none', !panelEl && 'focus:outline-none']}
	tabindex={panelEl ? undefined : -1}
	role={panelEl ? undefined : 'region'}
	aria-label={panelEl ? undefined : 'Execution replay'}
	onpointerdown={onPanelPointerDown}
>
	<RuntimeReplayShell
		{view}
		{captureOpen}
		{drawerOpen}
		{onClose}
		onOpenCapture={() => (captureOpen = true)}
		onOpenCalls={() => (drawerOpen = true)}
		onCloseDrawer={() => (drawerOpen = false)}
		{followSelectedLine}
		onSelectLine={(line) => {
			followSelectedLine = false;
			nav = selectReplayLine(view.tree, nav, view.navContext, line);
		}}
		onEnterCall={enterFrame}
		onSelectChild={selectChild}
		onSelectAncestor={selectFrame}
		onSelectDrawerCall={(key) => selectFrame(key, true)}
	>
		{#snippet capturePanel()}
			<RuntimeReplayFloatingPanel align="right" width={300} onClose={() => (captureOpen = false)}>
				<RuntimeReplayCaptureDetails header={view.header} health={view.health} />
			</RuntimeReplayFloatingPanel>
		{/snippet}
	</RuntimeReplayShell>
</div>
