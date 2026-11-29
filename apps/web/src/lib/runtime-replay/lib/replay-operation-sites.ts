import type { RuntimeReplayCallNode } from '~core/lib/runtime-replay';

export const lineForReplayOperation = (
	invocation: RuntimeReplayCallNode,
	operation: RuntimeReplayCallNode,
): number | null => {
	if (operation.key !== invocation.key) return null;
	return operation.throwLocation?.line ?? operation.line;
};

export const cycleReplayOperationAtLine = (
	invocation: RuntimeReplayCallNode,
	operations: RuntimeReplayCallNode[],
	line: number,
	currentKey: string | null,
): string | null => {
	const keys = operations
		.filter((operation) => lineForReplayOperation(invocation, operation) === line)
		.map((operation) => operation.key);
	if (keys.length === 0) return null;
	const currentIndex = currentKey ? keys.indexOf(currentKey) : -1;
	return keys[(currentIndex + 1) % keys.length] ?? null;
};

export const markedLinesForOperations = (
	invocation: RuntimeReplayCallNode,
	operations: RuntimeReplayCallNode[],
): number[] => {
	const lines: number[] = [];
	for (const operation of operations) {
		const line = lineForReplayOperation(invocation, operation);
		if (line != null) lines.push(line);
	}
	return lines;
};
