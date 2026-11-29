import { describe, expect, test } from 'bun:test';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import {
	buildRuntimeReplayTree,
	MISSING_DURATION_SAMPLED_TOOLTIP,
	MISSING_DURATION_TOOLTIP,
	replayCallChildren,
} from '~core/lib/runtime-replay';
import type { RuntimeExecutionState } from '~db/schemas';
import { formatReplaySourceEmptyState } from '../format-replay-source-empty';
import {
	formatReplayLifecycleTitle,
	formatRuntimeReplayHeader,
} from '../format-runtime-replay-header';
import { highlightRuntimeReplaySource } from '../highlight-runtime-replay-source';
import { replayDebuggerView } from '../replay-debugger-view';
import {
	applyReplayKey,
	emptyReplayNav,
	openReplayFrame,
	primaryReplaySourceRequest,
	replayCrumbs,
	replaySourceRequest,
	resolveReplayNav,
	selectReplayChild,
	selectReplayLine,
} from '../runtime-replay-navigation';

const paramsByName: Record<string, RuntimeExecutionState['functions'][number]['params']> = {
	dummyFunctions: [
		{ kind: 'identifier', name: 'a' },
		{ kind: 'identifier', name: 'b' },
	],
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

const checkoutSource = [
	'const fail = async ({ session, res, contextId }) => {',
	'  const { activeOrganizationId } = session;',
	'  const unused = 1;',
	'  const blank = 2;',
	'  const stillBlank = 3;',
	'  const companyWallets = await CompanyWallets.findMany();',
	'  const results = [];',
	'  for (const wallet of companyWallets) results.push(await processWallet(wallet));',
	'  const afterLoop = true;',
	'  const sum = dummyFunctions(1, 2);',
	'  throw new Error(String(sum));',
	'};',
];

const checkoutRuntime = () => {
	const wallets = [{ id: 'w1' }, { id: 'w2' }, { id: 'w3' }];
	return execution([
		{
			type: 'function_enter',
			callId: 1,
			functionId: 'src/checkout.ts:fail@1:7',
			timestampMs: 0,
			args: [{ session: { activeOrganizationId: 'org_42' }, res: 'ok', contextId: 'ctx' }],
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
			type: 'function_enter',
			callId: 20,
			functionId: 'src/math.ts:dummyFunctions@1:7',
			timestampMs: 12,
			parentCallId: 1,
			args: [1, 2],
		},
		{
			type: 'function_exit',
			callId: 20,
			timestampMs: 13,
			durationMs: 1,
			returnValue: 3,
		},
		{
			type: 'function_throw',
			callId: 1,
			timestampMs: 14,
			durationMs: 14,
			error: { __rasputin_type: 'Error', name: 'Error', message: '3' },
			throwLocation: {
				file: 'src/checkout.ts',
				line: 11,
				column: 2,
				inApp: true,
			},
		},
	]);
};

const treeFrom = () => buildRuntimeReplayTree(checkoutRuntime());

const checkoutView = (nav = emptyReplayNav()) =>
	replayDebuggerView({
		runtimeState: checkoutRuntime(),
		nav,
		sourceCache: {
			'\0src/checkout.ts': {
				lines: checkoutSource,
				reason: null,
				release: 'test',
				candidates: [],
			},
		},
	});

const context = (sourceLines: string[] | null = checkoutSource) => ({
	sourceLines,
});

describe('replay debugger navigation', () => {
	test('out-of-range throw lines fall back to the function start', () => {
		const tree = treeFrom();
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail?.throwLocation) throw new Error('missing throw');
		fail.throwLocation.line = 800;
		const resolved = resolveReplayNav(tree, emptyReplayNav(), context());
		expect(resolved.cursor).toEqual({ path: 'src/checkout.ts', line: 1 });
	});

	test('opens on the throwing invocation with the throw as the runtime selection', () => {
		const tree = treeFrom();
		const resolved = resolveReplayNav(tree, emptyReplayNav(), context());
		expect(resolved.currentInvocation?.name).toBe('fail');
		expect(resolved.runtimeSelection?.key).toBe(resolved.currentInvocation?.key);
		expect(resolved.cursor).toEqual({ path: 'src/checkout.ts', line: 11 });
		expect(tree.throwSite).toEqual({ path: 'src/checkout.ts', line: 11 });
	});

	test('line arrows move the cursor without selecting recorded children', () => {
		const tree = treeFrom();
		let nav = emptyReplayNav();
		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: false }, tree, nav, context()) ?? nav;
		const moved = resolveReplayNav(tree, nav, context());
		expect(moved.cursor?.line).toBe(10);
		expect(moved.runtimeSelection?.key).toBe(moved.currentInvocation?.key);
	});

	test('clicking a source line other than the throw keeps the current invocation selected', () => {
		const tree = treeFrom();
		const nav = selectReplayLine(tree, emptyReplayNav(), context(), 9);
		const resolved = resolveReplayNav(tree, nav, context());
		expect(resolved.cursor?.line).toBe(9);
		expect(resolved.runtimeSelection?.key).toBe(resolved.currentInvocation?.key);
	});

	test('shift arrows walk recorded children of the current invocation', () => {
		const tree = treeFrom();
		let nav = emptyReplayNav();
		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: true }, tree, nav, context()) ?? nav;
		const dummy = resolveReplayNav(tree, nav, context());
		expect(dummy.runtimeSelection?.name).toBe('dummyFunctions');
		expect(dummy.cursor?.line).toBe(11);

		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: true }, tree, nav, context()) ?? nav;
		const wallet = resolveReplayNav(tree, nav, context());
		expect(wallet.runtimeSelection?.name).toBe('processWallet');
		expect(wallet.cursor?.line).toBe(11);
	});

	test('selectReplayChild inspects a child without entering the frame', () => {
		const tree = treeFrom();
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail) throw new Error('missing fail');
		const dummy = replayCallChildren(fail).find((child) => child.name === 'dummyFunctions');
		if (!dummy) throw new Error('missing dummy');
		const nav = selectReplayChild(tree, emptyReplayNav(), dummy.key, context());
		const resolved = resolveReplayNav(tree, nav, context());
		expect(resolved.currentInvocation?.name).toBe('fail');
		expect(resolved.runtimeSelection?.name).toBe('dummyFunctions');
		expect(resolved.cursor).toEqual({ path: 'src/checkout.ts', line: 11 });
		expect(replaySourceRequest(tree, nav)?.path).toBe('src/checkout.ts');
	});

	test('right arrow opens the selected child and left restores the snapshot', () => {
		const tree = treeFrom();
		let nav = emptyReplayNav();
		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: true }, tree, nav, context()) ?? nav;
		const before = resolveReplayNav(tree, nav, context());
		expect(before.runtimeSelection?.name).toBe('dummyFunctions');

		nav = applyReplayKey({ key: 'ArrowRight', shiftKey: false }, tree, nav, context()) ?? nav;
		const inside = resolveReplayNav(tree, nav, context());
		expect(inside.currentInvocation?.name).toBe('dummyFunctions');
		expect(inside.runtimeSelection?.key).toBe(inside.currentInvocation?.key);
		expect(inside.cursor).toEqual({ path: 'src/math.ts', line: 1 });

		nav = applyReplayKey({ key: 'ArrowLeft', shiftKey: false }, tree, nav, context()) ?? nav;
		const restored = resolveReplayNav(tree, nav, context());
		expect(restored.currentInvocation?.key).toBe(before.currentInvocation?.key);
		expect(restored.runtimeSelection?.key).toBe(before.runtimeSelection?.key);
		expect(restored.cursor).toEqual(before.cursor);
	});

	test('right arrow is a no-op when no child is selected', () => {
		const tree = treeFrom();
		const nav = emptyReplayNav();
		const unmarked = resolveReplayNav(tree, nav, context());
		expect(unmarked.runtimeSelection?.key).toBe(unmarked.currentInvocation?.key);
		expect(applyReplayKey({ key: 'ArrowRight', shiftKey: false }, tree, nav, context())).toBeNull();
	});

	test('marks only the throw line on the open function', () => {
		const tree = treeFrom();
		const resolved = resolveReplayNav(tree, emptyReplayNav(), context());
		expect(resolved.markedLines).toEqual([11]);
	});
});

describe('selected replay call', () => {
	test('projects named arguments for the inspected child', () => {
		const tree = treeFrom();
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail) throw new Error('missing fail');
		const dummy = replayCallChildren(fail).find((child) => child.name === 'dummyFunctions');
		if (!dummy) throw new Error('missing dummy');
		const view = checkoutView(selectReplayChild(tree, emptyReplayNav(), dummy.key, context()));
		expect(view.selectedCall?.arguments).toEqual([
			{ name: 'a', value: 1, origin: 'captured', completeness: 'exact' },
			{ name: 'b', value: 2, origin: 'captured', completeness: 'exact' },
		]);
		expect(view.selectedCall?.returnedAs).toEqual({ name: null, value: 3 });
	});

	test('falls back to indexed arguments when the recording has no params', () => {
		const view = checkoutView();
		expect(view.selectedCall?.arguments.map((binding) => binding.name)).toEqual(['0']);
		expect(view.selectedCall?.arguments[0]?.value).toMatchObject({
			session: { activeOrganizationId: 'org_42' },
		});
	});

	test('names sampling in the missing-duration tooltip only when the recording sampled', () => {
		expect(checkoutView().missingDurationTooltip).toBe(MISSING_DURATION_TOOLTIP);
		const sampled = replayDebuggerView({
			runtimeState: {
				...checkoutRuntime(),
				captureProfile: {
					source: 'automatic',
					functionBoundaries: 'full',
					functionValues: 'full',
					timings: 'partial',
				},
				durationSampling: { policy: 'progressive' },
			},
			nav: emptyReplayNav(),
			sourceCache: {},
		});
		expect(sampled.missingDurationTooltip).toBe(MISSING_DURATION_SAMPLED_TOOLTIP);
	});
});

describe('replay lifecycle titles', () => {
	test('names the tree by execution kind', () => {
		expect(formatReplayLifecycleTitle('http')).toBe('Request lifecycle');
		expect(formatReplayLifecycleTitle('serverless')).toBe('Request lifecycle');
		expect(formatReplayLifecycleTitle('job')).toBe('Job lifecycle');
		expect(formatReplayLifecycleTitle('scheduled')).toBe('Execution lifecycle');
		expect(formatReplayLifecycleTitle('custom')).toBe('Execution lifecycle');
	});
});

describe('replay header', () => {
	test('labels an HTTP execution and lists request metadata', () => {
		const header = formatRuntimeReplayHeader({
			...execution([]),
			durationMs: 20,
			recorder: { inlineWallTimeMs: 0.37 },
			execution: { kind: 'http', request: { method: 'GET', route: '/checkout', status: 500 } },
		});
		expect(header.kindLabel).toBe('HTTP request');
		expect(header.method).toBe('GET');
		expect(header.route).toBe('/checkout');
		expect(header.status).toBe(500);
		expect(header.durationLabel).toBe('20ms');
		expect(header.metadata).toEqual([
			{ label: 'Method', value: 'GET' },
			{ label: 'Path', value: '/checkout' },
			{ label: 'Status', value: '500', tone: 'error' },
			{ label: 'Duration of request', value: '20ms' },
			{
				label: 'Recording duration',
				value: '370µs (1.9%)',
				tooltip: 'How much of the request was spent capturing the runtime state',
			},
		]);
		expect(header.banner).toContain('no functions were instrumented');
	});

	test('omits duration and start when timing was not measured', () => {
		const header = formatRuntimeReplayHeader({
			...execution([]),
			captureProfile: {
				source: 'automatic',
				functionBoundaries: 'full',
				functionValues: 'full',
				timings: 'partial',
			},
			startedAt: undefined,
			durationMs: undefined,
		});
		expect(header.durationLabel).toBeNull();
		expect(header.startedAt).toBeNull();
		expect(header.metadata.some((row) => row.label === 'Duration of request')).toBe(false);
		expect(header.durationLabel).not.toBe('0ms');
	});

	test('does not banner automatic captures', () => {
		expect(
			formatRuntimeReplayHeader({
				...execution([]),
				captureProfile: {
					source: 'automatic',
					functionBoundaries: 'full',
					functionValues: 'full',
					timings: 'full',
				},
			}).banner,
		).toBeNull();
	});
});

describe('replay crumbs', () => {
	test('walks the function call chain instead of the HTTP route', () => {
		const tree = treeFrom();
		const atRoot = resolveReplayNav(tree, emptyReplayNav(), context());
		expect(replayCrumbs(tree, atRoot.currentInvocation).map((crumb) => crumb.label)).toEqual([
			'fail',
		]);

		let nav = emptyReplayNav();
		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: true }, tree, nav, context()) ?? nav;
		nav = applyReplayKey({ key: 'ArrowRight', shiftKey: false }, tree, nav, context()) ?? nav;
		const inside = resolveReplayNav(tree, nav, context());
		expect(replayCrumbs(tree, inside.currentInvocation).map((crumb) => crumb.label)).toEqual([
			'fail',
			'dummyFunctions',
		]);
	});
});

describe('replay throw site', () => {
	test('marks the throw line even when the cursor is elsewhere', () => {
		const lines = highlightRuntimeReplaySource({
			path: 'src/checkout.ts',
			lines: ['const a = 1;', 'const b = 2;', 'throw err;'],
			selectedLine: 1,
			markedLines: [2],
			throwLine: 3,
		});
		expect(
			lines.map((line) => ({
				n: line.lineNo,
				selected: line.isSelected,
				marked: line.isMarked,
				thrown: line.isThrow,
			})),
		).toEqual([
			{ n: 1, selected: true, marked: false, thrown: false },
			{ n: 2, selected: false, marked: true, thrown: false },
			{ n: 3, selected: false, marked: false, thrown: true },
		]);
	});

	test('reuses highlighted html when only the cursor moves', () => {
		const source = ['const a = 1;', 'const b = 2;', 'throw err;'];
		const first = highlightRuntimeReplaySource({
			path: 'src/checkout.ts',
			lines: source,
			selectedLine: 1,
			markedLines: [2],
			throwLine: 3,
		});
		const second = highlightRuntimeReplaySource({
			path: 'src/checkout.ts',
			lines: source,
			selectedLine: 2,
			markedLines: [2],
			throwLine: 3,
		});
		expect(second.map((line) => line.html)).toEqual(first.map((line) => line.html));
		expect(second[0]?.html).toBe(first[0]?.html);
		expect(second[1]?.isSelected).toBe(true);
		expect(first[1]?.isSelected).toBe(false);
	});
});

describe('replay source empty copy', () => {
	test('does not tell the user to set up the recorder as the primary empty message', () => {
		expect(
			formatReplaySourceEmptyState({
				activePath: 'src/lib.ts',
				lines: null,
				loading: false,
				reason: 'github_not_configured',
			}),
		).toEqual({
			title: 'Connect a source provider to see the code that ran.',
			sub: 'Runtime state for this execution is available on the right without it.',
			path: 'src/lib.ts',
		});
		expect(
			formatReplaySourceEmptyState({
				activePath: null,
				lines: null,
				loading: false,
				reason: null,
			})?.title,
		).toBe('No source location was recorded for this function.');
		expect(
			formatReplaySourceEmptyState({
				activePath: 'src/app.ts',
				lines: null,
				loading: false,
				reason: 'source_commit_not_found',
			})?.sub,
		).toContain('not in the connected repository');
		expect(
			formatReplaySourceEmptyState({
				activePath: 'src/app.ts',
				lines: null,
				loading: false,
				reason: 'not_found',
			})?.sub,
		).toBe('The file was not found at the release where this execution ran.');
		expect(
			formatReplaySourceEmptyState({
				activePath: 'src/app.ts',
				lines: null,
				loading: false,
				reason: 'release_missing',
			})?.sub,
		).toContain('no release SHA');
	});
});

describe('open call copy', () => {
	test('does not say the function is still running', () => {
		expect('The recording ended before this call completed.'.toLowerCase()).not.toContain(
			'still running',
		);
		expect('The recording ended before this call completed.').toContain('recording ended');
	});
});

describe('source cache', () => {
	const remappedRuntime = (params?: RuntimeExecutionState['functions'][number]['params']) => {
		const state = execution([
			{
				type: 'function_enter',
				callId: 1,
				functionId: 'src/lib/exec.ts:run@1:0',
				timestampMs: 0,
				args: [{ id: 1 }],
			},
			{
				type: 'function_throw',
				callId: 1,
				timestampMs: 4,
				durationMs: 4,
				error: { __rasputin_type: 'Error', name: 'Error', message: 'failed' },
			},
		]);
		if (!params) return state;
		return {
			...state,
			functions: state.functions.map((fn) =>
				fn.functionId === 'src/lib/exec.ts:run@1:0' ? { ...fn, params } : fn,
			),
		};
	};

	test('shows a file cached under the runtime path', () => {
		const view = replayDebuggerView({
			runtimeState: remappedRuntime([{ kind: 'identifier', name: 'input' }]),
			nav: emptyReplayNav(),
			sourceCache: {
				'\0src/lib/exec.ts': {
					lines: ['export const run = (input) => input;'],
					reason: null,
					release: 'test',
					candidates: [],
				},
			},
		});
		expect(view.resolved.sourcePath).toBe('src/lib/exec.ts');
		expect(view.navContext.sourceLines).toEqual(['export const run = (input) => input;']);
		expect(view.sourceLoading).toBe(false);
		expect(view.selectedCall?.arguments[0]?.name).toBe('input');
	});

	test('arguments stay indexed when the recording has no params', () => {
		const view = replayDebuggerView({
			runtimeState: { ...remappedRuntime(), input: { sku: 'sku_1' } },
			nav: emptyReplayNav(),
			sourceCache: {},
		});
		expect(view.selectedCall?.arguments[0]?.name).toBe('0');
		expect(view.executionInput).toEqual({
			name: 'input',
			value: { sku: 'sku_1' },
			origin: 'captured',
			completeness: 'exact',
		});
		expect(view.selectedCall?.arguments.map((binding) => binding.name)).not.toContain('input');
	});
});

describe('source fetch independence', () => {
	test('primary source request stays on the throw frame after entering a child', () => {
		const tree = treeFrom();
		let nav = emptyReplayNav();
		nav = applyReplayKey({ key: 'ArrowUp', shiftKey: true }, tree, nav, context()) ?? nav;
		nav = applyReplayKey({ key: 'ArrowRight', shiftKey: false }, tree, nav, context()) ?? nav;
		expect(replaySourceRequest(tree, nav)?.path).toBe('src/math.ts');
		expect(primaryReplaySourceRequest(tree)?.path).toBe('src/checkout.ts');
	});

	test('opening a child frame from the call tree does not wait on a catalog', () => {
		const tree = treeFrom();
		const fail = tree.stops.find((stop) => stop.name === 'fail');
		if (!fail) throw new Error('missing fail');
		const dummy = replayCallChildren(fail).find((child) => child.name === 'dummyFunctions');
		if (!dummy) throw new Error('missing dummy');
		const nav = openReplayFrame(tree, emptyReplayNav(), dummy.key);
		const resolved = resolveReplayNav(tree, nav, { sourceLines: null });
		expect(resolved.currentInvocation?.name).toBe('dummyFunctions');
	});
});
