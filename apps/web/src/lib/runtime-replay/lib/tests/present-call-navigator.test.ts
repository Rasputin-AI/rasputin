import { describe, expect, test } from 'bun:test';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import { buildRuntimeReplayTree } from '~core/lib/runtime-replay';
import type { RuntimeExecutionState } from '~db/schemas';
import { presentCallNavigator } from '../present-call-navigator';
import { replayDebuggerView } from '../replay-debugger-view';
import type { ReplaySourceCacheEntry } from '../replay-source';
import {
	emptyReplayNav,
	enterReplayFrame,
	openReplayFrame,
	selectReplayChild,
	selectReplayLine,
} from '../runtime-replay-navigation';

const paramsByName: Record<string, RuntimeExecutionState['functions'][number]['params']> = {
	formatError: [{ kind: 'identifier', name: 'err' }],
};

const execution = (events: RuntimeExecutionState['events']): RuntimeExecutionState => ({
	version: RUNTIME_EXECUTION_STATE_VERSION,
	captureProfile: {
		source: events.length > 0 ? 'automatic' : 'scope-only',
		functionBoundaries: events.length > 0 ? 'full' : 'none',
		functionValues: events.length > 0 ? 'full' : 'none',
		timings: events.length > 0 ? 'full' : 'none',
	},
	executionId: 'exec',
	startedAt: '2026-01-01T00:00:00.000Z',
	durationMs: 20,
	execution: { kind: 'http', request: { method: 'GET', route: '/checkout' } },
	functions: [
		...new Set(events.flatMap((event) => ('functionId' in event ? [event.functionId] : []))),
	].map((functionId) => {
		const match = /^(.+):([^:@]+)@(\d+):(\d+)$/.exec(functionId);
		const name = match?.[2] ?? functionId;
		return {
			functionId,
			name,
			...(match
				? {
						source: {
							packageRelativePath: match[1] as string,
							line: Number(match[3]),
							column: Number(match[4]),
						},
					}
				: {}),
			...(paramsByName[name] ? { params: paramsByName[name] } : {}),
		};
	}),
	events,
});

const viewOf = (
	runtimeState: RuntimeExecutionState,
	nav = emptyReplayNav(),
	options: {
		sourceCache?: Record<string, ReplaySourceCacheEntry>;
	} = {},
) =>
	replayDebuggerView({
		runtimeState,
		nav,
		sourceCache: options.sourceCache ?? {},
	});

const nestedRuntime = () =>
	execution([
		{
			type: 'function_enter',
			callId: 1,
			functionId: 'src/checkout.ts:fail@1:7',
			timestampMs: 0,
			args: [],
		},
		{
			type: 'function_enter',
			callId: 2,
			functionId: 'src/checkout.ts:formatError@20:7',
			timestampMs: 1,
			parentCallId: 1,
			args: ['boom'],
		},
		{
			type: 'function_exit',
			callId: 2,
			timestampMs: 2,
			durationMs: 1,
			returnValue: 'boom',
		},
		{
			type: 'function_enter',
			callId: 3,
			functionId: 'src/math.ts:dummyFunctions@1:7',
			timestampMs: 3,
			parentCallId: 1,
			args: [1, 2],
		},
		{
			type: 'function_exit',
			callId: 3,
			timestampMs: 4,
			durationMs: 1,
			returnValue: 3,
		},
		{
			type: 'function_throw',
			callId: 1,
			timestampMs: 5,
			durationMs: 5,
			error: { name: 'Error', message: '3' },
			throwLocation: { file: 'src/checkout.ts', line: 12, column: 2, inApp: true },
		},
	]);

describe('call navigator', () => {
	test('lists direct children in recorded order without grouping repeats', () => {
		const wallets = [{ id: 'w1' }, { id: 'w2' }, { id: 'w3' }];
		const tree = buildRuntimeReplayTree(
			execution([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'src/checkout.ts:fail@1:7',
					timestampMs: 0,
					args: [],
				},
				{
					type: 'function_enter',
					callId: 2,
					functionId: 'src/db.ts:findMany@1:7',
					timestampMs: 1,
					parentCallId: 1,
					args: [],
				},
				{
					type: 'function_exit',
					callId: 2,
					timestampMs: 2,
					durationMs: 1,
					returnValue: wallets,
				},
				...wallets.flatMap((wallet, index) => {
					const callId = 10 + index;
					return [
						{
							type: 'function_enter' as const,
							callId,
							functionId: 'src/wallets.ts:processWallet@1:7',
							timestampMs: 3 + index * 2,
							parentCallId: 1,
							args: [wallet],
						},
						{
							type: 'function_exit' as const,
							callId,
							timestampMs: 4 + index * 2,
							durationMs: 1,
							returnValue: wallet.id,
						},
					];
				}),
				{
					type: 'function_throw',
					callId: 1,
					timestampMs: 14,
					durationMs: 14,
					error: { name: 'Error', message: 'boom' },
				},
			]),
		);
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail) throw new Error('missing fail');
		const navigator = presentCallNavigator(tree, fail);
		expect(navigator.children.map((child) => [child.kind, child.label, child.key])).toEqual([
			['call', 'findMany', 'call:2'],
			['call', 'processWallet', 'call:10'],
			['call', 'processWallet', 'call:11'],
			['call', 'processWallet', 'call:12'],
		]);
		const repeats = navigator.children.filter(
			(child) => child.kind === 'call' && child.label === 'processWallet',
		);
		expect(repeats.map((child) => child.kind === 'call' && child.occurrence)).toEqual([
			{ index: 1, of: 3 },
			{ index: 2, of: 3 },
			{ index: 3, of: 3 },
		]);
		const secondWallet = tree.stops.find((stop) => stop.key === 'call:11');
		if (!secondWallet) throw new Error('missing processWallet');
		expect(presentCallNavigator(tree, secondWallet).ancestors).toEqual([
			{ key: 'call:1', label: 'fail', occurrence: null },
			{ key: 'call:11', label: 'processWallet', occurrence: { index: 2, of: 3 } },
		]);
		expect(navigator.children.some((child) => child.label.includes('findMany('))).toBe(false);
	});

	test('shows a suppressed sibling as a summary, not an enterable call', () => {
		const tree = buildRuntimeReplayTree(
			execution([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'src/checkout.ts:fail@1:7',
					timestampMs: 0,
					args: [],
				},
				{
					type: 'function_enter',
					callId: 2,
					functionId: 'src/wallets.ts:processWallet@1:7',
					timestampMs: 1,
					parentCallId: 1,
					args: [{ id: 'w1' }],
				},
				{
					type: 'function_exit',
					callId: 2,
					timestampMs: 2,
					durationMs: 1,
					returnValue: 'w1',
				},
				{
					type: 'function_calls_suppressed',
					functionId: 'src/wallets.ts:processWallet@1:7',
					timestampMs: 3,
					lastTimestampMs: 8,
					suppressedCallCount: 300,
					totalDurationMs: 12,
					parentCallId: 1,
				},
				{
					type: 'function_throw',
					callId: 1,
					timestampMs: 14,
					durationMs: 14,
					error: { name: 'Error', message: 'boom' },
				},
			]),
		);
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail) throw new Error('missing fail');
		const navigator = presentCallNavigator(tree, fail);
		expect(navigator.children).toEqual([
			expect.objectContaining({ kind: 'call', key: 'call:2', label: 'processWallet' }),
			{
				kind: 'suppressed',
				key: expect.stringContaining('suppressed:'),
				label: 'processWallet',
				suppressedCallCount: 300,
				totalDurationMs: 12,
			},
		]);
	});

	test('parent and child navigation keeps the open function’s children, then swaps them on enter', () => {
		const runtimeState = nestedRuntime();
		const tree = buildRuntimeReplayTree(runtimeState);
		const context = { sourceLines: null };
		const atFail = viewOf(runtimeState);
		expect(atFail.navigator.ancestors.map((item) => item.label)).toEqual(['fail']);
		expect(atFail.navigator.children.map((child) => child.label)).toEqual([
			'formatError',
			'dummyFunctions',
		]);
		expect(atFail.resolved.sourcePath).toBe('src/checkout.ts');

		const afterLine = selectReplayLine(tree, emptyReplayNav(), context, 9);
		const stillFail = viewOf(runtimeState, afterLine);
		expect(stillFail.resolved.currentInvocation?.name).toBe('fail');
		expect(stillFail.navigator.children.map((child) => child.key)).toEqual(
			atFail.navigator.children.map((child) => child.key),
		);

		const insideSameFile = viewOf(
			runtimeState,
			enterReplayFrame(tree, emptyReplayNav(), 'call:2', context),
		);
		expect(insideSameFile.resolved.currentInvocation?.name).toBe('formatError');
		expect(insideSameFile.resolved.sourcePath).toBe('src/checkout.ts');
		expect(insideSameFile.navigator.ancestors.map((item) => item.label)).toEqual([
			'fail',
			'formatError',
		]);
		expect(insideSameFile.navigator.children).toEqual([]);
		expect(insideSameFile.selectedCall?.arguments.map((binding) => binding.name)).toEqual(['err']);

		const insideOtherNav = enterReplayFrame(tree, emptyReplayNav(), 'call:3', context);
		const insideOtherFile = viewOf(runtimeState, insideOtherNav);
		expect(insideOtherFile.resolved.currentInvocation?.name).toBe('dummyFunctions');
		expect(insideOtherFile.resolved.sourcePath).toBe('src/math.ts');
		expect(insideOtherFile.navigator.ancestors.map((item) => item.label)).toEqual([
			'fail',
			'dummyFunctions',
		]);

		const backToParent = viewOf(runtimeState, openReplayFrame(tree, insideOtherNav, 'call:1'));
		expect(backToParent.resolved.currentInvocation?.name).toBe('fail');
		expect(backToParent.resolved.sourcePath).toBe('src/checkout.ts');
		expect(backToParent.navigator.children.map((child) => child.label)).toEqual([
			'formatError',
			'dummyFunctions',
		]);
	});

	test('inspecting a child shows its values without changing the open function’s children', () => {
		const runtimeState = nestedRuntime();
		const tree = buildRuntimeReplayTree(runtimeState);
		const sourceLines = [
			'const fail = async () => {',
			'  const a = 1;',
			'  const b = 2;',
			'  const formatted = formatError(err);',
			'  const c = 3;',
			'  const sum = dummyFunctions(1, 2);',
			'  const d = 4;',
			'  const e = 5;',
			'  const f = 6;',
			'  const g = 7;',
			'  const h = 8;',
			'  throw new Error(String(sum));',
		];
		const sourceCache = {
			'\0src/checkout.ts': {
				lines: sourceLines,
				reason: null,
				release: 'test',
				candidates: [],
			},
		};
		const options = { sourceCache };
		const atFail = viewOf(runtimeState, emptyReplayNav(), options);
		const childKeys = atFail.navigator.children.map((child) => child.key);
		expect(atFail.navigator.children.map((child) => child.label)).toEqual([
			'formatError',
			'dummyFunctions',
		]);
		expect(atFail.selectedCall?.name).toBe('fail');

		const context = { sourceLines };
		const inspecting = viewOf(
			runtimeState,
			selectReplayChild(tree, emptyReplayNav(), 'call:2', context),
			options,
		);
		expect(inspecting.resolved.currentInvocation?.name).toBe('fail');
		expect(inspecting.resolved.sourcePath).toBe('src/checkout.ts');
		expect(inspecting.inspectedChildKey).toBe('call:2');
		expect(inspecting.selectedCall?.name).toBe('formatError');
		expect(inspecting.selectedCall?.arguments.map((binding) => binding.name)).toEqual(['err']);
		expect(inspecting.navigator.children.map((child) => child.label)).toEqual([
			'formatError',
			'dummyFunctions',
		]);
		expect(inspecting.navigator.children.map((child) => child.key)).toEqual(childKeys);

		const unmarked = viewOf(
			runtimeState,
			selectReplayLine(tree, emptyReplayNav(), context, 5),
			options,
		);
		expect(unmarked.resolved.currentInvocation?.name).toBe('fail');
		expect(unmarked.inspectedChildKey).toBeNull();
		expect(unmarked.selectedCall?.name).toBe('fail');
		expect(unmarked.navigator.children.map((child) => child.key)).toEqual(childKeys);
	});
});
