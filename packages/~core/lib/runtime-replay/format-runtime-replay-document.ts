import type { RuntimeExecutionState } from '~db/schemas';
import { formatDurationMs } from '../format-duration-ms';
import { buildRuntimeReplayTree, type RuntimeReplayNode } from './build-runtime-replay-tree';
import { describeReplayValue } from './describe-replay-value';
import { captureProfileExplanation, runtimeCaptureCompleteness } from './format-capture-profile';
import { projectReplayParams } from './project-replay-params';
import { replayCallHonestyNote } from './replay-call-honesty';
import { replayFunctionParams } from './replay-function-params';
import { normalizeReplaySourcePath } from './replay-source-path';
import { replayCallTimingLabel, replaySuppressedTimingLabel } from './replay-timing-label';
import { REPLAY_PREVIEW } from './replay-value-preview-label';

const EXECUTION_KIND: Record<RuntimeExecutionState['execution']['kind'], string> = {
	http: 'HTTP',
	serverless: 'Serverless',
	job: 'Job',
	scheduled: 'Scheduled',
	custom: 'Custom',
	interaction: 'Interaction',
	detached: 'Detached',
};

const leafText = (described: ReturnType<typeof describeReplayValue>): string => {
	if (described.kind === 'primitive') return described.text;
	if (described.kind === 'redacted') return REPLAY_PREVIEW.redacted;
	if (described.kind === 'error') {
		return described.message ? `${described.name}: ${described.message}` : described.name;
	}
	if (described.kind === 'object') return '{}';
	if (described.kind === 'array') return '[]';
	if (described.label === REPLAY_PREVIEW.function) return 'function';
	return described.label;
};

const locationText = (
	path: string | null | undefined,
	line: number | null | undefined,
): string | null => {
	if (!path) return null;
	const normalized = normalizeReplaySourcePath(path);
	return line == null ? normalized : `${normalized}:${line}`;
};

const outcomeLabel = (outcome: 'open' | 'return' | 'throw'): string => {
	if (outcome === 'throw') return 'threw';
	if (outcome === 'return') return 'returned';
	return 'open';
};

const executionLine = (state: RuntimeExecutionState): string => {
	const request = state.execution.request;
	const method = request?.method?.trim();
	const route = request?.route?.trim();
	const requestText =
		method || route
			? `${method ?? ''} ${route ?? ''}${request?.status == null ? '' : ` → ${request.status}`}`.trim()
			: null;
	const kind = requestText
		? `${EXECUTION_KIND[state.execution.kind]} ${requestText}`
		: [EXECUTION_KIND[state.execution.kind], state.execution.name].filter(Boolean).join(' ');
	return state.durationMs == null ? kind : `${kind} · ${formatDurationMs(state.durationMs)}`;
};

const appendNode = (
	lines: string[],
	node: RuntimeReplayNode,
	runtimeState: RuntimeExecutionState,
	depth: number,
): void => {
	const pad = '  '.repeat(depth);
	if (node.kind === 'suppressed') {
		const at = locationText(node.path, node.line);
		const duration = ` · ${replaySuppressedTimingLabel(node)}`;
		lines.push(
			`${pad}${node.name}${at ? ` — ${at}` : ''} ×${node.suppressedCallCount} similar calls omitted${duration}`,
		);
		return;
	}

	const at = locationText(node.path, node.line);
	const timing = replayCallTimingLabel(node.durationMs, node.outcome);
	const duration = timing == null ? '' : ` · ${timing}`;
	lines.push(
		`${pad}${node.name}${at ? ` — ${at}` : ''}${duration} · ${outcomeLabel(node.outcome)}`,
	);

	const honesty = replayCallHonestyNote(node);
	if (honesty) lines.push(`${pad}  ${honesty}`);

	if (node.argsOmitted) {
		lines.push(`${pad}  args: omitted`);
	} else if (node.args !== undefined) {
		const params = replayFunctionParams(node.functionId, runtimeState);
		const bindings =
			params.length > 0
				? projectReplayParams(params, node.args)
				: node.args.map((value, index) => ({ name: `arg${index}`, value }));
		if (bindings.length > 0) {
			lines.push(`${pad}  args:`);
			for (const binding of bindings) {
				appendLabeledValue(lines, `${pad}    `, binding.name, binding.value);
			}
		}
	}

	for (const child of node.children) {
		appendNode(lines, child, runtimeState, depth + 1);
	}

	if (node.outcome === 'return' && node.returnValue !== undefined) {
		appendLabeledValue(lines, `${pad}  `, 'return', node.returnValue);
	}

	if (node.outcome === 'throw' && node.error !== undefined) {
		appendLabeledValue(lines, `${pad}  `, 'threw', node.error);
		const throwAt = node.throwLocation
			? locationText(node.throwLocation.file, node.throwLocation.line)
			: null;
		if (throwAt) lines.push(`${pad}    at ${throwAt}`);
	}
};

const appendLabeledValue = (lines: string[], pad: string, label: string, value: unknown): void => {
	const described = describeReplayValue(value);
	if (described.kind === 'object' && described.entries.length > 0) {
		lines.push(`${pad}${label}:`);
		for (const [key, nested] of described.entries) {
			appendLabeledValue(lines, `${pad}  `, key, nested);
		}
		return;
	}

	if (described.kind === 'array' && described.items.length > 0) {
		lines.push(`${pad}${label}:`);
		for (const [index, item] of described.items.entries()) {
			appendLabeledValue(lines, `${pad}  `, `[${index}]`, item);
		}
		return;
	}

	lines.push(`${pad}${label}: ${leafText(described)}`);
};

export const formatRuntimeReplayDocument = (runtimeState: RuntimeExecutionState | null): string => {
	if (!runtimeState) {
		return '# Recorded execution\n\nNo runtime state was captured for this occurrence.\n';
	}

	const completeness = runtimeCaptureCompleteness(runtimeState);
	const explanation = captureProfileExplanation(runtimeState.captureProfile);
	const tree = buildRuntimeReplayTree(runtimeState);
	const lines = [
		'# Recorded execution',
		'',
		`Capture is ${completeness}.`,
		...(explanation ? [explanation] : []),
		'',
		executionLine(runtimeState),
	];

	if ('input' in runtimeState) {
		lines.push('', '## Input', '');
		appendLabeledValue(lines, '', 'input', runtimeState.input);
	}

	if (tree.roots.length === 0) {
		lines.push('', 'No function calls were recorded.');
		return `${lines.join('\n')}\n`;
	}

	lines.push('', '## Calls', '');
	for (const node of tree.roots) {
		appendNode(lines, node, runtimeState, 0);
	}

	return `${lines.join('\n')}\n`;
};
