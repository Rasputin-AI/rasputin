import type { RuntimeReplayCallNode, RuntimeReplayNode } from '~core/lib/runtime-replay';

type ReplayDrawerItem =
	| { type: 'call'; node: RuntimeReplayCallNode }
	| { type: 'suppressed'; node: Extract<RuntimeReplayNode, { kind: 'suppressed' }> };

export const presentCallDrawerItems = (parent: RuntimeReplayCallNode): ReplayDrawerItem[] =>
	parent.children.map((child) =>
		child.kind === 'suppressed'
			? { type: 'suppressed', node: child }
			: { type: 'call', node: child },
	);

export const recordedCallCount = (nodes: RuntimeReplayNode[]): number => {
	let total = 0;
	for (const node of nodes) {
		if (node.kind === 'suppressed') {
			total += node.suppressedCallCount;
			continue;
		}
		total += 1 + recordedCallCount(node.children);
	}
	return total;
};
