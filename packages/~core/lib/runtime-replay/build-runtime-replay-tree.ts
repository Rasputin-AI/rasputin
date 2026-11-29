import type { RuntimeExecutionState } from '~db/schemas';
import { normalizeReplaySourcePath } from './replay-source-path';

type RuntimeExecutionEvent = RuntimeExecutionState['events'][number];

type RuntimeReplayThrowLocation = {
	file: string;
	line: number | null;
	column: number | null;
	function?: string;
	inApp: boolean;
};

type RuntimeReplaySuppressedNode = {
	kind: 'suppressed';
	key: string;
	functionId: string;
	path: string | null;
	name: string;
	line: number | null;
	source?: RuntimeExecutionState['functions'][number]['source'];
	parentCallId?: number;
	timestampMs?: number;
	lastTimestampMs?: number;
	suppressedCallCount: number;
	sampledDurationCount?: number;
	sampledDurationMs?: number;
	totalDurationMs?: number;
};

export type RuntimeReplayTree = {
	roots: RuntimeReplayNode[];
	stops: RuntimeReplayCallNode[];
	defaultStopKey: string | null;
	throwSite: { path: string; line: number } | null;
	files: string[];
};

export type RuntimeReplayCallNode = {
	kind: 'call';
	key: string;
	callId: number;
	functionId: string;
	path: string | null;
	name: string;
	line: number | null;
	source?: RuntimeExecutionState['functions'][number]['source'];
	args?: unknown[];
	argsOmitted?: true;
	provenance?: 'observed' | 'inferred' | 'inferred-ambiguous' | 'unlinked';
	capturedAt?: 'enter' | 'throw';
	parentCallId?: number;
	timestampMs?: number;
	durationMs?: number;
	outcome: 'open' | 'return' | 'throw';
	returnValue?: unknown;
	error?: unknown;
	throwLocation?: RuntimeReplayThrowLocation;
	children: RuntimeReplayNode[];
};

export type RuntimeReplayNode = RuntimeReplayCallNode | RuntimeReplaySuppressedNode;

export const replayCallChildren = (node: RuntimeReplayCallNode): RuntimeReplayCallNode[] => {
	return node.children.filter((child): child is RuntimeReplayCallNode => child.kind === 'call');
};

const identity = (
	functionId: string,
	definitions: Map<string, RuntimeExecutionState['functions'][number]>,
) => {
	const definition = definitions.get(functionId);
	const source = definition?.source;
	return {
		functionId,
		path: source?.repositoryPath ?? source?.packageRelativePath ?? null,
		name: definition?.name ?? functionId,
		line: source?.line ?? null,
		source,
	};
};

const parentKey = (parentCallId: number | undefined): number | 'root' => {
	return parentCallId ?? 'root';
};

const replayStopSourcePath = (stop: RuntimeReplayCallNode): string | null => {
	return stop.throwLocation?.file ?? stop.path;
};

export const buildRuntimeReplayTree = (state: RuntimeExecutionState): RuntimeReplayTree => {
	const byId = new Map<number, RuntimeReplayCallNode>();
	const childrenOf = new Map<number | 'root', RuntimeReplayNode[]>();
	const definitions = new Map(
		state.functions.map((definition) => [definition.functionId, definition]),
	);

	const appendChild = (parentCallId: number | undefined, node: RuntimeReplayNode) => {
		const key = parentCallId !== undefined && byId.has(parentCallId) ? parentCallId : 'root';
		const siblings = childrenOf.get(key);
		if (siblings) {
			siblings.push(node);
			return;
		}
		childrenOf.set(key, [node]);
	};

	for (const [index, event] of state.events.entries()) {
		appendEvent(event, index, definitions, byId, appendChild);
	}

	const attachChildren = (nodes: RuntimeReplayNode[]) => {
		for (const node of nodes) {
			if (node.kind !== 'call') continue;
			node.children = childrenOf.get(node.callId) ?? [];
			attachChildren(node.children);
		}
	};

	const roots = childrenOf.get('root') ?? [];
	attachChildren(roots);

	const stops = [...byId.values()];
	const throwStops = stops.filter((stop) => stop.outcome === 'throw');
	const throwStop = throwStops.find((stop) => stop.throwLocation) ?? throwStops.at(-1) ?? null;
	const defaultStop = throwStop ?? stops.at(-1) ?? null;
	const throwLocation = throwStop?.throwLocation;

	return {
		roots,
		stops,
		defaultStopKey: defaultStop?.key ?? null,
		throwSite:
			throwLocation?.file && throwLocation.line != null
				? { path: normalizeReplaySourcePath(throwLocation.file), line: throwLocation.line }
				: null,
		files: uniquePaths(stops, defaultStop),
	};
};

const appendEvent = (
	event: RuntimeExecutionEvent,
	index: number,
	definitions: Map<string, RuntimeExecutionState['functions'][number]>,
	byId: Map<number, RuntimeReplayCallNode>,
	appendChild: (parentCallId: number | undefined, node: RuntimeReplayNode) => void,
) => {
	if (event.type === 'function_enter') {
		const parsed = identity(event.functionId, definitions);
		const node: RuntimeReplayCallNode = {
			kind: 'call',
			key: `call:${event.callId}`,
			callId: event.callId,
			functionId: parsed.functionId,
			path: parsed.path,
			name: parsed.name,
			line: parsed.line,
			...(parsed.source ? { source: parsed.source } : {}),
			args: event.args,
			...(event.argsOmitted ? { argsOmitted: true as const } : {}),
			...(event.provenance ? { provenance: event.provenance } : {}),
			...(event.capturedAt ? { capturedAt: event.capturedAt } : {}),
			parentCallId: event.parentCallId,
			timestampMs: event.timestampMs,
			outcome: 'open',
			children: [],
		};
		byId.set(event.callId, node);
		appendChild(event.parentCallId, node);
		return;
	}

	if (event.type === 'function_exit' || event.type === 'function_throw') {
		const node = byId.get(event.callId);
		if (!node) return;
		node.durationMs = event.durationMs;
		if (event.type === 'function_exit') {
			node.outcome = 'return';
			node.returnValue = event.returnValue;
			return;
		}
		node.outcome = 'throw';
		node.error = event.error;
		if (event.throwLocation) {
			const throwSource = event.throwLocation.source;
			node.throwLocation = {
				file: normalizeReplaySourcePath(
					throwSource?.repositoryPath ??
						throwSource?.packageRelativePath ??
						event.throwLocation.file,
				),
				line: event.throwLocation.line ?? null,
				column: event.throwLocation.column ?? null,
				function: event.throwLocation.function,
				inApp: event.throwLocation.inApp,
			};
		}
		return;
	}

	if (event.type !== 'function_calls_suppressed') return;

	const parsed = identity(event.functionId, definitions);
	appendChild(event.parentCallId, {
		kind: 'suppressed',
		key: `suppressed:${parentKey(event.parentCallId)}:${event.functionId}:${index}`,
		functionId: parsed.functionId,
		path: parsed.path,
		name: parsed.name,
		line: parsed.line,
		...(parsed.source ? { source: parsed.source } : {}),
		...(event.parentCallId === undefined ? {} : { parentCallId: event.parentCallId }),
		...(event.timestampMs === undefined ? {} : { timestampMs: event.timestampMs }),
		...(event.lastTimestampMs === undefined ? {} : { lastTimestampMs: event.lastTimestampMs }),
		suppressedCallCount: event.suppressedCallCount,
		...(typeof event.sampledDurationCount === 'number'
			? { sampledDurationCount: event.sampledDurationCount }
			: {}),
		...(typeof event.sampledDurationMs === 'number'
			? { sampledDurationMs: event.sampledDurationMs }
			: {}),
		...(event.totalDurationMs === undefined ? {} : { totalDurationMs: event.totalDurationMs }),
	});
};

const uniquePaths = (
	stops: RuntimeReplayCallNode[],
	preferred: RuntimeReplayCallNode | null,
): string[] => {
	const files: string[] = [];
	const seen = new Set<string>();
	const add = (path: string | null) => {
		if (!path) return;
		const normalized = normalizeReplaySourcePath(path);
		if (seen.has(normalized)) return;
		seen.add(normalized);
		files.push(normalized);
	};

	add(preferred ? replayStopSourcePath(preferred) : null);
	for (const stop of stops) {
		add(replayStopSourcePath(stop));
		add(stop.path);
	}
	return files;
};
