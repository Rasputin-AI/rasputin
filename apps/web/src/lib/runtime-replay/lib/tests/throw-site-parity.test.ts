import { describe, expect, test } from 'bun:test';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import { buildRuntimeReplayTree, throwLineForOpenSource } from '~core/lib/runtime-replay';
import type { RuntimeExecutionState } from '~db/schemas';
import { highlightRuntimeReplaySource } from '../highlight-runtime-replay-source';

const state = (events: RuntimeExecutionState['events']): RuntimeExecutionState => ({
	version: RUNTIME_EXECUTION_STATE_VERSION,
	captureProfile: {
		source: 'automatic',
		functionBoundaries: 'full',
		functionValues: 'full',
		timings: 'full',
	},
	executionId: 'exec',
	startedAt: '2026-01-01T00:00:00.000Z',
	durationMs: 8,
	execution: { kind: 'interaction' },
	functions: [
		{
			functionId: 'rf_submit',
			name: 'submitCreateRecipientForm',
			source: { packageRelativePath: 'src/submit-create-recipient-form.ts', line: 11 },
		},
		{
			functionId: 'rf_child',
			name: 'blockRecipient',
			source: { packageRelativePath: 'src/submit-create-recipient-form.ts', line: 3 },
		},
	],
	events,
});

const throwAt = (file: string, line: number, callId = 1) => ({
	type: 'function_throw' as const,
	callId,
	timestampMs: 7,
	durationMs: 7,
	error: { name: 'Error', message: 'Critical: Function blocked' },
	throwLocation: { file, line, column: 2, inApp: true },
});

describe('throw-site gutter', () => {
	test('direct throw marks the exact line on the open file', () => {
		const tree = buildRuntimeReplayTree(
			state([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'rf_submit',
					timestampMs: 0,
					args: [],
				},
				throwAt('src/submit-create-recipient-form.ts', 24),
			]),
		);
		expect(tree.throwSite).toEqual({ path: 'src/submit-create-recipient-form.ts', line: 24 });
		const lines = highlightRuntimeReplaySource({
			path: 'src/submit-create-recipient-form.ts',
			lines: Array.from({ length: 30 }, (_, index) => `line ${index + 1}`),
			selectedLine: 24,
			markedLines: [],
			throwLine: throwLineForOpenSource(tree.throwSite, 'src/submit-create-recipient-form.ts'),
		});
		expect(lines.find((line) => line.isThrow)?.lineNo).toBe(24);
	});

	test('nested throw keeps the originating child line', () => {
		const tree = buildRuntimeReplayTree(
			state([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'rf_submit',
					timestampMs: 0,
					args: [],
				},
				{
					type: 'function_enter',
					callId: 2,
					functionId: 'rf_child',
					timestampMs: 1,
					parentCallId: 1,
					args: [],
				},
				throwAt('src/submit-create-recipient-form.ts', 4, 2),
				{
					type: 'function_throw',
					callId: 1,
					timestampMs: 8,
					durationMs: 8,
					error: { __rasputin_type: 'ErrorReference', callId: 2 },
				},
			]),
		);
		expect(tree.throwSite).toEqual({ path: 'src/submit-create-recipient-form.ts', line: 4 });
	});

	test('async throw after await and remapped Windows paths still match', () => {
		const tree = buildRuntimeReplayTree(
			state([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'rf_submit',
					timestampMs: 0,
					args: [],
				},
				{
					type: 'awaited',
					callId: 1,
					timestampMs: 3,
					value: { kind: 'opaque', jsType: 'object' },
				},
				throwAt('src\\submit-create-recipient-form.ts', 24),
			]),
		);
		expect(tree.throwSite).toEqual({ path: 'src/submit-create-recipient-form.ts', line: 24 });
		expect(throwLineForOpenSource(tree.throwSite, './src/submit-create-recipient-form.ts')).toBe(
			24,
		);
	});

	test('generated chunk paths are not presented as the throw site when a remapped file exists', () => {
		const tree = buildRuntimeReplayTree(
			state([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'rf_submit',
					timestampMs: 0,
					args: [],
				},
				throwAt('src/submit-create-recipient-form.ts', 24),
			]),
		);
		expect(throwLineForOpenSource(tree.throwSite, 'assets/app.js')).toBeNull();
		expect(throwLineForOpenSource(tree.throwSite, 'src/submit-create-recipient-form.ts')).toBe(24);
		expect(
			throwLineForOpenSource(tree.throwSite, 'apps/web/src/submit-create-recipient-form.ts'),
		).toBe(24);
	});
});
