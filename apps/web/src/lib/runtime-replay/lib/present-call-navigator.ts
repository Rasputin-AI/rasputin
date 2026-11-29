import type {
	RuntimeReplayCallNode,
	RuntimeReplayNode,
	RuntimeReplayTree,
} from '~core/lib/runtime-replay';

export type ReplayNavigatorOccurrence = {
	index: number;
	of: number;
};

export type ReplayNavigatorAncestor = {
	key: string;
	label: string;
	occurrence: ReplayNavigatorOccurrence | null;
};

export type ReplayNavigatorChild =
	| {
			kind: 'call';
			key: string;
			label: string;
			outcome: RuntimeReplayCallNode['outcome'];
			durationMs?: number;
			occurrence: ReplayNavigatorOccurrence | null;
	  }
	| {
			kind: 'suppressed';
			key: string;
			label: string;
			suppressedCallCount: number;
			sampledDurationCount?: number;
			sampledDurationMs?: number;
			totalDurationMs?: number;
	  };

const parentCall = (
	stops: RuntimeReplayCallNode[],
	node: RuntimeReplayCallNode,
): RuntimeReplayCallNode | null => {
	if (node.parentCallId == null) return null;
	return stops.find((stop) => stop.callId === node.parentCallId) ?? null;
};

const recordedSiblings = (
	tree: RuntimeReplayTree,
	node: RuntimeReplayCallNode,
): RuntimeReplayNode[] => {
	const parent = parentCall(tree.stops, node);
	return parent ? parent.children : tree.roots;
};

const occurrenceAmong = (
	siblings: RuntimeReplayNode[],
	node: RuntimeReplayCallNode,
): ReplayNavigatorOccurrence | null => {
	const peers = siblings.filter(
		(sibling): sibling is RuntimeReplayCallNode =>
			sibling.kind === 'call' && sibling.name === node.name,
	);
	if (peers.length <= 1) return null;
	const index = peers.findIndex((peer) => peer.key === node.key);
	if (index < 0) return null;
	return { index: index + 1, of: peers.length };
};

export const presentCallNavigator = (
	tree: RuntimeReplayTree,
	currentInvocation: RuntimeReplayCallNode | null,
): { ancestors: ReplayNavigatorAncestor[]; children: ReplayNavigatorChild[] } => {
	if (!currentInvocation) return { ancestors: [], children: [] };

	const chain: RuntimeReplayCallNode[] = [];
	let node: RuntimeReplayCallNode | null = currentInvocation;
	while (node) {
		chain.unshift(node);
		node = parentCall(tree.stops, node);
	}

	return {
		ancestors: chain.map((item) => ({
			key: item.key,
			label: item.name,
			occurrence: occurrenceAmong(recordedSiblings(tree, item), item),
		})),
		children: currentInvocation.children.map((child) => {
			if (child.kind === 'suppressed') {
				return {
					kind: 'suppressed' as const,
					key: child.key,
					label: child.name,
					suppressedCallCount: child.suppressedCallCount,
					...(child.sampledDurationCount === undefined
						? {}
						: { sampledDurationCount: child.sampledDurationCount }),
					...(child.sampledDurationMs === undefined
						? {}
						: { sampledDurationMs: child.sampledDurationMs }),
					...(child.totalDurationMs === undefined
						? {}
						: { totalDurationMs: child.totalDurationMs }),
				};
			}
			return {
				kind: 'call' as const,
				key: child.key,
				label: child.name,
				outcome: child.outcome,
				...(child.durationMs != null ? { durationMs: child.durationMs } : {}),
				occurrence: occurrenceAmong(currentInvocation.children, child),
			};
		}),
	};
};
