import { capturedValueCompleteness } from '~core/lib/runtime-derivation/captured-value-markers';
import {
	buildRuntimeReplayTree,
	type KnownReplayBinding,
	MISSING_DURATION_SAMPLED_TOOLTIP,
	MISSING_DURATION_TOOLTIP,
	projectReplayParams,
	type RuntimeReplayCallNode,
	type RuntimeReplayNode,
	type RuntimeReplayTree,
	replayCallHonestyNote,
	replayFunctionParams,
} from '~core/lib/runtime-replay';
import type { RuntimeExecutionState } from '~db/schemas';
import { formatRuntimeReplayHeader } from './format-runtime-replay-header';
import { presentCallNavigator } from './present-call-navigator';
import { presentCaptureHealth } from './present-capture-health';
import { type ReplaySourceCacheEntry, replaySourceCacheLookup } from './replay-source';
import {
	primaryReplaySourceRequest,
	type ReplayNavState,
	replaySourceRequest,
	resolveReplayNav,
} from './runtime-replay-navigation';

export type SelectedReplayCallDetails = {
	name: string;
	durationMs?: number;
	arguments: KnownReplayBinding[];
	returnedAs?: { name: string | null; value: unknown };
	threw?: unknown;
};

const calleeIdent = (name: string): string => name.split('.').at(-1) ?? name;

const argumentsForCall = (
	node: RuntimeReplayCallNode,
	runtimeState: RuntimeExecutionState,
): KnownReplayBinding[] => {
	const params = replayFunctionParams(node.functionId, runtimeState);

	if (node.argsOmitted || node.args === undefined) {
		return [
			{
				name: 'arguments',
				value: undefined,
				origin: 'unavailable',
				completeness: capturedValueCompleteness(undefined),
			},
		];
	}

	const bindings =
		params.length > 0
			? projectReplayParams(params, node.args)
			: node.args.map((value, index) => ({
					name: String(index),
					value,
					origin: 'captured' as const,
					completeness: capturedValueCompleteness(value),
				}));

	return bindings.map((binding) => ({
		...binding,
		origin: binding.origin === 'unavailable' ? 'unavailable' : ('captured' as const),
		completeness: capturedValueCompleteness(binding.value),
	}));
};

const selectedReplayCall = (
	runtimeSelection: RuntimeReplayCallNode | null,
	runtimeState: RuntimeExecutionState,
): SelectedReplayCallDetails | null => {
	if (!runtimeSelection) return null;

	return {
		name: runtimeSelection.name,
		durationMs: runtimeSelection.durationMs,
		arguments: argumentsForCall(runtimeSelection, runtimeState),
		returnedAs:
			runtimeSelection.outcome === 'return'
				? { name: null, value: runtimeSelection.returnValue }
				: undefined,
		threw: runtimeSelection.outcome === 'throw' ? runtimeSelection.error : undefined,
	};
};

export const replayDebuggerView = (input: {
	runtimeState: RuntimeExecutionState;
	nav: ReplayNavState;
	sourceCache: Record<string, ReplaySourceCacheEntry>;
	tree?: RuntimeReplayTree;
}) => {
	const tree = input.tree ?? buildRuntimeReplayTree(input.runtimeState);
	const header = formatRuntimeReplayHeader(input.runtimeState);
	const sourceRequest = replaySourceRequest(tree, input.nav);
	const primaryRequest = primaryReplaySourceRequest(tree);
	const sourceEntry = replaySourceCacheLookup(input.sourceCache, sourceRequest);
	const primaryEntry = replaySourceCacheLookup(input.sourceCache, primaryRequest);
	const sourceLines = sourceEntry?.lines ?? null;
	const navContext = { sourceLines };
	const resolved = resolveReplayNav(tree, input.nav, navContext);

	const parentFrame = resolved.currentInvocation
		? (tree.stops.find((stop) => stop.callId === resolved.currentInvocation?.parentCallId) ?? null)
		: null;

	const inspectingChild = Boolean(
		resolved.currentInvocation &&
			resolved.runtimeSelection &&
			resolved.runtimeSelection.key !== resolved.currentInvocation.key,
	);

	const detailsNode = inspectingChild ? resolved.runtimeSelection : resolved.currentInvocation;
	const selectedCall = selectedReplayCall(detailsNode, input.runtimeState);

	const executionInput =
		'input' in input.runtimeState
			? {
					name: 'input',
					value: input.runtimeState.input,
					origin: 'captured' as const,
					completeness: capturedValueCompleteness(input.runtimeState.input),
				}
			: null;

	const suppressedCount = parentFrame
		? parentFrame.children
				.filter(
					(node): node is Extract<RuntimeReplayNode, { kind: 'suppressed' }> =>
						node.kind === 'suppressed',
				)
				.filter(
					(node) => calleeIdent(node.name) === calleeIdent(resolved.currentInvocation?.name ?? ''),
				)
				.reduce((total, node) => total + node.suppressedCallCount, 0)
		: 0;

	return {
		tree,
		header,
		navContext,
		resolved,
		selectedCall,
		executionInput,
		callOutcome: detailsNode?.outcome ?? 'open',
		navigator: presentCallNavigator(tree, resolved.currentInvocation),
		inspectedChildKey: inspectingChild ? (resolved.runtimeSelection?.key ?? null) : null,
		health: presentCaptureHealth({
			runtimeState: input.runtimeState,
			source: {
				ready: !primaryRequest || primaryEntry !== undefined,
				reason: primaryEntry?.reason ?? null,
			},
		}),
		sourceRequests: [sourceRequest, primaryRequest],
		sourceLoading: Boolean(sourceRequest && sourceEntry === undefined),
		sourceReason: sourceEntry?.reason ?? null,
		missingDurationTooltip: input.runtimeState.durationSampling
			? MISSING_DURATION_SAMPLED_TOOLTIP
			: MISSING_DURATION_TOOLTIP,
		suppressedCopy:
			[
				resolved.runtimeSelection ? replayCallHonestyNote(resolved.runtimeSelection) : null,
				suppressedCount > 0
					? `${suppressedCount} similar executions were summarized. Individual arguments and results for those calls were not retained.`
					: null,
			]
				.filter((part): part is string => Boolean(part))
				.join(' ') || null,
	};
};
