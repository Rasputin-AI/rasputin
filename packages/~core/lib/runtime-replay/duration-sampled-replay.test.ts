import { describe, expect, test } from 'bun:test';
import type { RuntimeExecutionState } from '~db/schemas';
import { buildRuntimeReplayTree } from './build-runtime-replay-tree';
import { formatRuntimeReplayDocument } from './format-runtime-replay-document';

const state = {
	version: 4,
	captureProfile: {
		source: 'automatic',
		functionBoundaries: 'full',
		functionValues: 'none',
		timings: 'partial',
	},
	executionId: 'exec',
	execution: { kind: 'http', request: { method: 'GET', route: '/s1' } },
	functions: [
		{ functionId: 'parent', name: 'parent' },
		{ functionId: 'child', name: 'child' },
	],
	events: [
		{ type: 'function_enter', callId: 1, functionId: 'parent', timestampMs: 1, argsOmitted: true },
		{ type: 'function_enter', callId: 2, functionId: 'child', parentCallId: 1, argsOmitted: true },
		{ type: 'function_exit', callId: 2 },
		{
			type: 'function_calls_suppressed',
			functionId: 'child',
			parentCallId: 1,
			suppressedCallCount: 29,
			sampledDurationCount: 1,
			sampledDurationMs: 1.2,
		},
		{ type: 'function_throw', callId: 1, timestampMs: 8 },
	],
} satisfies RuntimeExecutionState;

describe('duration-sampled replay', () => {
	test('keeps recorded order and stable keys when timestamps are absent', () => {
		const tree = buildRuntimeReplayTree(state);
		expect(tree.roots.map((node) => node.kind === 'call' && node.name)).toEqual(['parent']);
		const parent = tree.roots[0];
		if (parent?.kind !== 'call') throw new Error('missing parent');
		expect(parent.children.map((node) => node.kind)).toEqual(['call', 'suppressed']);
		const child = parent.children[0];
		const summary = parent.children[1];
		if (child?.kind !== 'call' || summary?.kind !== 'suppressed') {
			throw new Error('missing children');
		}
		expect(child.timestampMs).toBeUndefined();
		expect(child.durationMs).toBeUndefined();
		expect(summary.key).toBe('suppressed:1:child:3');
		expect(summary.key).not.toContain('undefined');
		expect(summary.totalDurationMs).toBeUndefined();
		expect(summary.sampledDurationCount).toBe(1);
		expect(summary.sampledDurationMs).toBe(1.2);
		const again = buildRuntimeReplayTree(state);
		expect(again.roots[0]?.kind === 'call' && again.roots[0].children[1]?.key).toBe(summary.key);
	});

	test('formatter says no duration instead of zero', () => {
		const text = formatRuntimeReplayDocument(state);
		expect(text).toContain('Capture is partial.');
		expect(text).toContain('no duration');
		expect(text).toContain('1.2ms across 1 of 29');
		expect(text).not.toContain('×29 similar calls omitted · 0ms');
		expect(text).not.toContain('child · 0');
	});

	test('formatter shows execution input separately from call arguments', () => {
		const text = formatRuntimeReplayDocument({ ...state, input: { sku: 'sku_1', qty: 2 } });
		expect(text).toContain('## Input');
		expect(text).toContain('sku: "sku_1"');
		expect(text).toContain('qty: 2');
		expect(text.indexOf('## Input')).toBeLessThan(text.indexOf('## Calls'));
	});
});
