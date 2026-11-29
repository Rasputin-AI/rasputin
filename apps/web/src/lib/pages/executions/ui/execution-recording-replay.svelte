<script lang="ts">
	import { RuntimeReplayDebugger } from '$lib/runtime-replay';
	import type { ReplaySourceLoader } from '$lib/runtime-replay/lib';
	import type { RuntimeExecutionState } from '~db/schemas';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { fetchExecutionRecording } from '../lib';
	import { fetchExecutionRecordingSourceFile } from '../lib/fetch-execution-recording-source-file';

	interface Props {
		projectId: string;
		recordingId: string;
		onClose: () => void;
	}

	let { projectId, recordingId, onClose }: Props = $props();

	let panelEl = $state<HTMLElement | undefined>(undefined);
	let loading = $state(true);
	let runtimeState = $state.raw<RuntimeExecutionState | null>(null);

	const loadSource: ReplaySourceLoader = (request) => {
		return fetchExecutionRecordingSourceFile({
			projectId,
			recordingId,
			path: request.path,
			...(request.packageName ? { packageName: request.packageName } : {}),
		});
	};

	const attachOverlay = (element: HTMLElement) => {
		document.body.appendChild(element);
		document.body.style.overflowY = 'hidden';

		return () => {
			document.body.style.removeProperty('overflow-y');
			element.remove();
		};
	};

	const attachPanel = (element: HTMLElement) => {
		panelEl = element;
		element.focus();

		return () => {
			if (panelEl === element) panelEl = undefined;
		};
	};

	const onBackdropClick = (event: MouseEvent) => {
		if (event.target === event.currentTarget) onClose();
	};

	$effect(() => {
		const pid = projectId;
		const id = recordingId;

		let cancelled = false;

		loading = true;
		runtimeState = null;

		void fetchExecutionRecording(pid, id)
			.then((payload) => {
				if (cancelled) return;
				runtimeState = payload.runtime_state;
				loading = false;
			})
			.catch(() => {
				if (cancelled) return;
				runtimeState = null;
				loading = false;
			});

		return () => {
			cancelled = true;
		};
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	{@attach attachOverlay}
	class="fixed inset-0 z-200 flex items-center justify-center bg-black/40"
	onclick={onBackdropClick}
>
	<div
		{@attach attachPanel}
		class="flex h-[95dvh] w-[95vw] min-w-0 flex-col overflow-hidden rounded-md border border-border-default bg-background-default shadow-focus outline-none"
		tabindex="-1"
		role="dialog"
		aria-modal="true"
		aria-label="Execution recording replay"
	>
		{#if loading}
			<div class="flex h-full items-center justify-center gap-2 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				Loading recording…
			</div>
		{:else if runtimeState}
			<RuntimeReplayDebugger {panelEl} {runtimeState} {loadSource} {onClose} />
		{:else}
			<div class="flex h-full items-center justify-center text-sm text-foreground-light">
				This recording could not be opened.
			</div>
		{/if}
	</div>
</div>
