import {
	normalizeReplaySourcePath,
	type RuntimeReplayCallNode,
	type RuntimeReplayTree,
	replayCallChildren,
	replaySourcePathsEqual,
} from '~core/lib/runtime-replay';
import {
	cycleReplayOperationAtLine,
	lineForReplayOperation,
	markedLinesForOperations,
} from './replay-operation-sites';
import { replaySourceCacheKey } from './replay-source';

type ReplaySourceCursor = {
	path: string;
	line: number;
};

type ReplayNavSnapshot = {
	cursor: ReplaySourceCursor | null;
	currentInvocationKey: string | null;
	runtimeSelectionKey: string | null;
};

export type ReplayNavState = ReplayNavSnapshot & {
	history: ReplayNavSnapshot[];
};

export type ReplayNavContext = {
	sourceLines: string[] | null;
};

export type ReplayCrumb = {
	key: string;
	label: string;
};

export type ResolvedReplayNav = {
	currentInvocation: RuntimeReplayCallNode | null;
	operations: RuntimeReplayCallNode[];
	runtimeSelection: RuntimeReplayCallNode | null;
	cursor: ReplaySourceCursor | null;
	sourcePath: string | null;
	markedLines: number[];
};

export const emptyReplayNav = (): ReplayNavState => ({
	cursor: null,
	currentInvocationKey: null,
	runtimeSelectionKey: null,
	history: [],
});

const parentReplayCall = (
	stops: RuntimeReplayCallNode[],
	node: RuntimeReplayCallNode,
): RuntimeReplayCallNode | null => {
	if (node.parentCallId == null) return null;
	return stops.find((stop) => stop.callId === node.parentCallId) ?? null;
};

const operationsInFrame = (invocation: RuntimeReplayCallNode): RuntimeReplayCallNode[] => {
	const children = replayCallChildren(invocation);
	if (invocation.outcome === 'throw') return [...children, invocation];
	return children.length > 0 ? children : [invocation];
};

const findStop = (
	stops: RuntimeReplayCallNode[],
	key: string | null,
): RuntimeReplayCallNode | null => {
	if (!key) return null;
	return stops.find((stop) => stop.key === key) ?? null;
};

const invocationImplementationCursor = (node: RuntimeReplayCallNode): ReplaySourceCursor | null => {
	const path = invocationSourcePath(node);
	const line = node.line;
	if (!path || line == null) return null;
	return { path, line };
};

const invocationSourcePath = (invocation: RuntimeReplayCallNode): string | null => {
	return invocation.path ? normalizeReplaySourcePath(invocation.path) : invocation.path;
};

const defaultCursor = (
	invocation: RuntimeReplayCallNode,
	runtimeSelection: RuntimeReplayCallNode,
	sourcePath: string | null,
): ReplaySourceCursor | null => {
	const line = lineForReplayOperation(invocation, runtimeSelection);
	if (sourcePath && line != null) return { path: sourcePath, line };
	return invocationImplementationCursor(invocation);
};

const clampCursor = (
	cursor: ReplaySourceCursor | null,
	sourceLines: string[] | null,
	fallback: ReplaySourceCursor | null,
): ReplaySourceCursor | null => {
	if (!cursor) return null;
	if (!sourceLines || sourceLines.length === 0) return cursor;
	if (cursor.line >= 1 && cursor.line <= sourceLines.length) return cursor;
	return fallback ?? { path: cursor.path, line: 1 };
};

const selectionBelongsToInvocation = (
	invocation: RuntimeReplayCallNode,
	node: RuntimeReplayCallNode | null,
): boolean => {
	if (!node) return false;
	if (node.key === invocation.key) return true;
	return replayCallChildren(invocation).some((child) => child.key === node.key);
};

const selectedChild = (
	invocation: RuntimeReplayCallNode,
	runtimeSelection: RuntimeReplayCallNode | null,
): RuntimeReplayCallNode | null => {
	if (!runtimeSelection || runtimeSelection.key === invocation.key) return null;
	return selectionBelongsToInvocation(invocation, runtimeSelection) ? runtimeSelection : null;
};

export const resolveReplayNav = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
): ResolvedReplayNav => {
	const fallback = findStop(tree.stops, tree.defaultStopKey) ?? tree.stops.at(-1) ?? null;
	const currentInvocation = findStop(tree.stops, state.currentInvocationKey) ?? fallback;
	if (!currentInvocation) {
		return {
			currentInvocation: null,
			operations: [],
			runtimeSelection: null,
			cursor: null,
			sourcePath: null,
			markedLines: [],
		};
	}

	const operations = operationsInFrame(currentInvocation);
	const requested = findStop(tree.stops, state.runtimeSelectionKey);
	const runtimeSelection =
		requested && selectionBelongsToInvocation(currentInvocation, requested)
			? requested
			: currentInvocation;

	const sourcePath = invocationSourcePath(currentInvocation);
	const implementationCursor = invocationImplementationCursor(currentInvocation);
	const cursor = clampCursor(
		state.cursor && sourcePath && replaySourcePathsEqual(state.cursor.path, sourcePath)
			? state.cursor
			: defaultCursor(currentInvocation, runtimeSelection, sourcePath),
		context.sourceLines,
		implementationCursor,
	);

	return {
		currentInvocation,
		operations,
		runtimeSelection,
		cursor,
		sourcePath,
		markedLines: markedLinesForOperations(currentInvocation, operations),
	};
};

export const replaySourceRequest = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
): { path: string; packageName?: string; cacheKey: string } | null => {
	const resolved = resolveReplayNav(tree, state, { sourceLines: null });
	if (!resolved.sourcePath) return null;
	const packageName = resolved.currentInvocation?.source?.packageName;
	return {
		path: resolved.sourcePath,
		...(packageName ? { packageName } : {}),
		cacheKey: replaySourceCacheKey(packageName, resolved.sourcePath),
	};
};

export const primaryReplaySourceRequest = (tree: RuntimeReplayTree) =>
	replaySourceRequest(tree, emptyReplayNav());

const snapshotOf = (resolved: ResolvedReplayNav): ReplayNavSnapshot => ({
	cursor: resolved.cursor,
	currentInvocationKey: resolved.currentInvocation?.key ?? null,
	runtimeSelectionKey: resolved.runtimeSelection?.key ?? null,
});

const withResolvedKeys = (
	state: ReplayNavState,
	resolved: ResolvedReplayNav,
	patch: Partial<ReplayNavSnapshot>,
): ReplayNavState => ({
	history: state.history,
	cursor: patch.cursor !== undefined ? patch.cursor : resolved.cursor,
	currentInvocationKey:
		patch.currentInvocationKey !== undefined
			? patch.currentInvocationKey
			: (resolved.currentInvocation?.key ?? null),
	runtimeSelectionKey:
		patch.runtimeSelectionKey !== undefined
			? patch.runtimeSelectionKey
			: (resolved.runtimeSelection?.key ?? null),
});

const operationsOnLine = (
	invocation: RuntimeReplayCallNode,
	operations: RuntimeReplayCallNode[],
	line: number,
): RuntimeReplayCallNode[] =>
	operations.filter((operation) => lineForReplayOperation(invocation, operation) === line);

const moveSourceLine = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
	direction: -1 | 1,
): ReplayNavState => {
	const resolved = resolveReplayNav(tree, state, context);
	if (!resolved.cursor || !resolved.currentInvocation) return state;
	const max = context.sourceLines?.length ?? resolved.cursor.line;
	const nextLine = Math.max(1, Math.min(max, resolved.cursor.line + direction));
	const onLine = operationsOnLine(resolved.currentInvocation, resolved.operations, nextLine);
	const keepSelection = onLine.some(
		(operation) => operation.key === resolved.runtimeSelection?.key,
	);
	return withResolvedKeys(state, resolved, {
		cursor: { path: resolved.cursor.path, line: nextLine },
		runtimeSelectionKey: keepSelection
			? (resolved.runtimeSelection?.key ?? null)
			: (onLine[0]?.key ?? resolved.currentInvocation.key),
	});
};

const stepRecorded = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
	direction: -1 | 1,
): ReplayNavState => {
	const resolved = resolveReplayNav(tree, state, context);
	const invocation = resolved.currentInvocation;
	if (!invocation || resolved.operations.length === 0) return state;

	const inOps = resolved.operations.findIndex(
		(operation) => operation.key === resolved.runtimeSelection?.key,
	);
	let next: RuntimeReplayCallNode | undefined;
	if (inOps < 0) {
		next = direction === 1 ? resolved.operations[0] : (resolved.runtimeSelection ?? invocation);
	} else {
		const nextIndex = Math.max(0, Math.min(resolved.operations.length - 1, inOps + direction));
		next = resolved.operations[nextIndex];
	}
	if (!next) return state;

	const line = lineForReplayOperation(invocation, next);
	const path = resolved.cursor?.path ?? resolved.sourcePath;
	return withResolvedKeys(state, resolved, {
		runtimeSelectionKey: next.key,
		cursor: path && line != null ? { path, line } : resolved.cursor,
	});
};

const enterSelection = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
): ReplayNavState | null => {
	const resolved = resolveReplayNav(tree, state, context);
	const invocation = resolved.currentInvocation;
	if (!invocation) return null;
	const target = selectedChild(invocation, resolved.runtimeSelection);
	if (!target) return null;
	return enterReplayFrame(tree, state, target.key, context);
};

const leaveSelection = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
): ReplayNavState | null => {
	const previous = state.history.at(-1);
	if (previous) {
		return {
			...previous,
			history: state.history.slice(0, -1),
		};
	}
	const resolved = resolveReplayNav(tree, state, context);
	const invocation = resolved.currentInvocation;
	if (!invocation) return null;
	const parent = parentReplayCall(tree.stops, invocation);
	if (!parent) return null;
	return {
		...openReplayFrame(tree, state, parent.key),
		history: [],
	};
};

export const openReplayFrame = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	key: string,
): ReplayNavState => {
	const node = findStop(tree.stops, key);
	if (!node) return state;
	const operations = operationsInFrame(node);
	const runtimeSelection = node.outcome === 'throw' ? (operations.at(-1) ?? node) : node;
	const line = lineForReplayOperation(node, runtimeSelection);
	const path = invocationSourcePath(node);
	return {
		history: state.history,
		currentInvocationKey: node.key,
		runtimeSelectionKey: runtimeSelection.key,
		cursor: path && line != null ? { path, line } : invocationImplementationCursor(node),
	};
};

export const enterReplayFrame = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	key: string,
	context: ReplayNavContext,
): ReplayNavState => {
	const resolved = resolveReplayNav(tree, state, context);
	const next = openReplayFrame(tree, state, key);
	if (next.currentInvocationKey === resolved.currentInvocation?.key) return next;
	return {
		...next,
		history: [...state.history, snapshotOf(resolved)],
	};
};

export const selectReplayChild = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	key: string,
	context: ReplayNavContext,
): ReplayNavState => {
	const resolved = resolveReplayNav(tree, state, context);
	const invocation = resolved.currentInvocation;
	if (!invocation) return state;

	const child = findStop(tree.stops, key);
	if (!child || !selectionBelongsToInvocation(invocation, child)) return state;

	return withResolvedKeys(state, resolved, {
		runtimeSelectionKey: child.key,
	});
};

export const selectReplayLine = (
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
	line: number,
): ReplayNavState => {
	const resolved = resolveReplayNav(tree, state, context);
	if (!resolved.currentInvocation || !resolved.cursor) return state;
	const nextKey = cycleReplayOperationAtLine(
		resolved.currentInvocation,
		resolved.operations,
		line,
		resolved.runtimeSelection?.key ?? null,
	);
	return withResolvedKeys(state, resolved, {
		cursor: { path: resolved.cursor.path, line },
		runtimeSelectionKey: nextKey ?? resolved.currentInvocation.key,
	});
};

export const replayCrumbs = (
	tree: RuntimeReplayTree,
	frame: RuntimeReplayCallNode | null,
): ReplayCrumb[] => {
	if (!frame) return [];

	const chain: RuntimeReplayCallNode[] = [];
	let node: RuntimeReplayCallNode | null = frame;
	while (node) {
		chain.unshift(node);
		node = parentReplayCall(tree.stops, node);
	}
	return chain.map((item) => ({ key: item.key, label: item.name }));
};

export const applyReplayKey = (
	event: { key: string; shiftKey: boolean },
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
): ReplayNavState | null => {
	if (event.key === 'ArrowUp' && event.shiftKey) return stepRecorded(tree, state, context, -1);
	if (event.key === 'ArrowDown' && event.shiftKey) return stepRecorded(tree, state, context, 1);
	if (event.key === 'ArrowUp') return moveSourceLine(tree, state, context, -1);
	if (event.key === 'ArrowDown') return moveSourceLine(tree, state, context, 1);
	if (event.key === 'ArrowRight' || event.key === 'Enter') {
		return enterSelection(tree, state, context);
	}
	if (event.key === 'ArrowLeft' || event.key === 'Backspace') {
		return leaveSelection(tree, state, context);
	}
	return null;
};

export const applyFocusedReplayKey = (
	event: KeyboardEvent,
	panelEl: HTMLElement | undefined,
	tree: RuntimeReplayTree,
	state: ReplayNavState,
	context: ReplayNavContext,
): ReplayNavState | null => {
	const active = document.activeElement;
	if (!panelEl || (active !== panelEl && !panelEl.contains(active))) return null;
	if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return null;
	const next = applyReplayKey(event, tree, state, context);
	if (next) event.preventDefault();
	return next;
};
