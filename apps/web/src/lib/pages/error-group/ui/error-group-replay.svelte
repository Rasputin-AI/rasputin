<script lang="ts">
	import { RuntimeReplayDebugger } from '$lib/runtime-replay';
	import type { ReplaySourceLoader } from '$lib/runtime-replay/lib';
	import type { RuntimeExecutionState } from '~db/schemas';
	import { fetchSourceFile } from '../lib/fetch-source-file';
	import ErrorGroupReplayOverlay from './error-group-replay-overlay.svelte';

	interface Props {
		errorGroupId: string;
		occurrenceId: string;
		runtimeState: RuntimeExecutionState;
		onClose: () => void;
	}

	let { errorGroupId, occurrenceId, runtimeState, onClose }: Props = $props();

	let panelEl = $state<HTMLElement | undefined>(undefined);

	const loadSource: ReplaySourceLoader = (request) =>
		fetchSourceFile({
			errorGroupId,
			occurrenceId,
			path: request.path,
			...(request.packageName ? { packageName: request.packageName } : {}),
		});
</script>

<ErrorGroupReplayOverlay bind:panelEl {onClose}>
	<RuntimeReplayDebugger {panelEl} {runtimeState} {loadSource} {onClose} />
</ErrorGroupReplayOverlay>
