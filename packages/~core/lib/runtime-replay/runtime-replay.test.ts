import { describe, expect, test } from 'bun:test';
import type { RuntimeExecutionState } from '~db/schemas';
import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';
import { RUNTIME_EXECUTION_STATE_VERSION } from '../../constants/runtime-execution-state-version';
import {
	rasputinOmitted,
	rasputinRedacted,
	rasputinUnknown,
} from '../runtime-derivation/rasputin-wire-tag';
import { buildRuntimeReplayTree } from './build-runtime-replay-tree';
import { replayValueSummary } from './describe-replay-value';
import { projectReplayParams } from './project-replay-params';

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
		return {
			functionId,
			name: match?.[2] ?? functionId,
			...(match
				? {
						source: {
							packageRelativePath: match[1] as string,
							line: Number(match[3]),
							column: Number(match[4]),
						},
					}
				: {}),
		};
	}),
	events,
});

describe('param projection', () => {
	test('projects structured params', () => {
		expect(
			projectReplayParams(
				[
					{
						kind: 'object',
						properties: [
							{ key: 'session', binding: { kind: 'identifier', name: 'session' } },
							{ key: 'res', binding: { kind: 'identifier', name: 'res' } },
						],
					},
				],
				[{ session: { activeOrganizationId: 'org_42' }, res: 'ok' }],
			),
		).toEqual([
			{ name: 'session', value: { activeOrganizationId: 'org_42' } },
			{ name: 'res', value: 'ok' },
		]);
	});
});

describe('replay default stop', () => {
	test('opens the originating throw when parents also threw', () => {
		const tree = buildRuntimeReplayTree(
			execution([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'src/form.ts:handleSubmit@1:1',
					timestampMs: 0,
					args: [{}],
				},
				{
					type: 'function_enter',
					callId: 2,
					functionId: 'src/form.ts:submitCreateRecipientForm@11:1',
					timestampMs: 1,
					parentCallId: 1,
					args: ['Avery'],
				},
				{
					type: 'function_throw',
					callId: 2,
					timestampMs: 4,
					durationMs: 3,
					error: { name: 'Error', message: 'blocked' },
					throwLocation: {
						file: 'src/form.ts',
						line: 24,
						column: 2,
						inApp: true,
					},
				},
				{
					type: 'function_throw',
					callId: 1,
					timestampMs: 5,
					durationMs: 5,
					error: { __rasputin_type: 'ErrorReference', callId: 2 },
				},
			]),
		);
		expect(tree.defaultStopKey).toBe('call:2');
		expect(tree.throwSite).toEqual({ path: 'src/form.ts', line: 24 });
	});

	test('preserves inferred throw-time ancestry and does not upgrade it', () => {
		const tree = buildRuntimeReplayTree(
			execution([
				{
					type: 'function_enter',
					callId: 1,
					functionId: 'src/form.ts:handleSubmit@1:1',
					timestampMs: 0,
					provenance: 'inferred',
					capturedAt: 'throw',
					argsOmitted: true,
				},
				{
					type: 'function_enter',
					callId: 2,
					functionId: 'src/form.ts:submitCreateRecipientForm@11:1',
					timestampMs: 1,
					parentCallId: 1,
					args: ['Avery'],
					provenance: 'observed',
				},
				{
					type: 'function_throw',
					callId: 2,
					timestampMs: 4,
					durationMs: 3,
					error: { name: 'Error', message: 'blocked' },
					throwLocation: { file: 'src/form.ts', line: 24, column: 2, inApp: true },
				},
			]),
		);
		const inferred = tree.stops.find((stop) => stop.callId === 1);
		const observed = tree.stops.find((stop) => stop.callId === 2);
		expect(inferred?.provenance).toBe('inferred');
		expect(inferred?.capturedAt).toBe('throw');
		expect(observed?.provenance).toBe('observed');
		expect(observed?.capturedAt).toBeUndefined();
		expect(tree.stops.find((stop) => stop.callId === 1)?.provenance).not.toBe('observed');
	});

	test('Node enters without provenance stay unlabeled', () => {
		const tree = buildRuntimeReplayTree(
			execution([
				{
					type: 'function_enter',
					callId: 8,
					functionId: 'src/checkout.ts:checkout@1:1',
					timestampMs: 0,
					args: [],
				},
			]),
		);
		expect(tree.stops[0]?.provenance).toBeUndefined();
		expect(tree.stops[0]?.capturedAt).toBeUndefined();
	});
});

describe('replay inspector summaries', () => {
	test('renders primitives and collections like an IDE inspector', () => {
		expect(replayValueSummary({ kind: 'primitive', value: 'Avery Chen' })).toBe('"Avery Chen"');
		expect(replayValueSummary({ kind: 'opaque', jsType: 'function' })).toBe('ƒ');
		expect(replayValueSummary({ kind: 'opaque', jsType: 'object' })).toBe('Object · unavailable');
		expect(replayValueSummary({ kind: 'opaque', jsType: 'object', array: true })).toBe(
			'Array · unavailable',
		);
		expect(replayValueSummary({ kind: 'accessor' })).toBe('Accessor · not evaluated');
		expect(replayValueSummary({ kind: 'struct', entries: [] })).toBe('{}');
		expect(replayValueSummary({ kind: 'struct', array: true, entries: [] })).toBe('[]');
		expect(replayValueSummary({})).toBe('{}');
		expect(replayValueSummary([])).toBe('[]');
		expect(
			replayValueSummary({
				kind: 'struct',
				entries: [{ key: 'id', value: 1 }],
				truncated: true,
				reason: 'wide_object',
			}),
		).toBe('Object · partial');
		expect(replayValueSummary(3)).toBe('3');
		expect(replayValueSummary('org_42')).toBe('"org_42"');
		expect(replayValueSummary(true)).toBe('true');
		expect(replayValueSummary(null)).toBe('null');
		expect(replayValueSummary([1, 2])).toBe('Array(2)');
		expect(replayValueSummary({ a: 1 })).toBe('Object');
		expect(replayValueSummary(RASPUTIN_REDACTED)).toBe(RASPUTIN_REDACTED);
		expect(replayValueSummary(rasputinRedacted())).toBe(RASPUTIN_REDACTED);
		expect(replayValueSummary(rasputinUnknown())).toBe('unknown');
		expect(replayValueSummary(rasputinOmitted())).toBe('omitted');
		expect(replayValueSummary(undefined)).toBe('omitted');
		expect(replayValueSummary({ __rasputin_type: 'undefined' })).toBe('undefined');
		expect(replayValueSummary({ kind: 'undefined' })).toBe('undefined');
		expect(replayValueSummary({ kind: 'hole' })).toBe('empty');
		expect(replayValueSummary({ kind: 'hole' })).not.toBe('undefined');
		expect(replayValueSummary({ kind: 'shared' })).toBe('Shared reference');
		expect(replayValueSummary({ kind: 'circular' })).toBe('Circular reference');
		expect(replayValueSummary({ __rasputin_type: 'Error' })).toBe('unknown');
		expect(
			replayValueSummary({
				__rasputin_type: 'instance',
				__rasputin_class: 'SelectQueryBuilder',
			}),
		).toBe('SelectQueryBuilder');
		expect(
			replayValueSummary({
				kind: 'struct',
				array: true,
				entries: [{ key: '0', value: { kind: 'primitive', value: 1 } }],
				truncated: true,
				reason: 'max_keys',
			}),
		).toBe('Array(1) · partial');
		expect(
			replayValueSummary({
				kind: 'struct',
				entries: [
					{ key: 'success', value: { kind: 'primitive', value: true } },
					{ key: 'recipient', value: { kind: 'opaque', jsType: 'object' } },
				],
			}),
		).toBe('Object · partial');
		expect(
			replayValueSummary({
				__rasputin_truncated: true,
				__reason: 'max_array_elements',
				__original_length: 1001,
			}),
		).toBe('max array elements (1001)');
	});
});
