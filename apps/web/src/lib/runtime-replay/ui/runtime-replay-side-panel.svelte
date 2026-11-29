<script lang="ts">
	import type { KnownReplayBinding } from '~core/lib/runtime-replay';
	import type {
		ReplayNavigatorAncestor,
		ReplayNavigatorChild,
	} from '../lib/present-call-navigator';
	import type { SelectedReplayCallDetails } from '../lib/replay-debugger-view';
	import RuntimeReplayCallChildren from './runtime-replay-call-children.svelte';
	import RuntimeReplayCallPath from './runtime-replay-call-path.svelte';
	import RuntimeReplayCurrentCall from './runtime-replay-current-call.svelte';
	import RuntimeReplayExecutionInput from './runtime-replay-execution-input.svelte';

	interface Props {
		ancestors: ReplayNavigatorAncestor[];
		childRows: ReplayNavigatorChild[];
		call: SelectedReplayCallDetails | null;
		executionInput: KnownReplayBinding | null;
		callOutcome: 'open' | 'return' | 'throw';
		suppressedCopy: string | null;
		inspectedChildKey: string | null;
		missingDurationTooltip: string;
		onSelectAncestor: (key: string) => void;
		onSelectChild: (key: string) => void;
		onEnterChild: (key: string) => void;
	}

	let {
		ancestors,
		childRows,
		call,
		executionInput,
		callOutcome,
		suppressedCopy,
		inspectedChildKey,
		missingDurationTooltip,
		onSelectAncestor,
		onSelectChild,
		onEnterChild,
	}: Props = $props();
</script>

<div class="flex h-full min-h-0 flex-col bg-background-default">
	<RuntimeReplayCallPath {ancestors} onSelect={onSelectAncestor} />
	<div class="min-h-0 flex-1 overflow-auto">
		{#if executionInput}
			<RuntimeReplayExecutionInput binding={executionInput} />
		{/if}

		<RuntimeReplayCurrentCall
			{call}
			outcome={callOutcome}
			{suppressedCopy}
			{missingDurationTooltip}
		/>

		<RuntimeReplayCallChildren
			rows={childRows}
			inspectedKey={inspectedChildKey}
			onSelect={onSelectChild}
			onEnter={onEnterChild}
		/>
	</div>
</div>
