import { describe, expect, test } from 'bun:test';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import type { RuntimeExecutionState, StackFrame } from '~db/schemas';
import { withRuntimeThrowLocation } from '../with-runtime-throw-location';

const runtimeState = (): RuntimeExecutionState => ({
	version: RUNTIME_EXECUTION_STATE_VERSION,
	captureProfile: {
		source: 'automatic',
		functionBoundaries: 'full',
		functionValues: 'full',
		timings: 'full',
	},
	executionId: 'exec-throw-location',
	startedAt: '2026-08-26T08:17:27.525Z',
	durationMs: 12,
	execution: { kind: 'http' },
	functions: [],
	events: [
		{
			type: 'function_throw',
			callId: 2,
			timestampMs: 10,
			durationMs: 2,
			error: { name: 'Error', message: 'boom', __rasputin_type: 'Error' },
		},
		{
			type: 'function_throw',
			callId: 1,
			timestampMs: 11,
			durationMs: 4,
			error: { __rasputin_type: 'ErrorReference', callId: 2 },
		},
	],
});

const stackFrame: StackFrame = {
	filename: 'apps/api/src/routes/company-wallets/get-company-wallets.handler.ts',
	function: 'getCompanyWallets',
	lineno: 31,
	colno: 13,
	in_app: true,
};

describe('withRuntimeThrowLocation', () => {
	test('adds the resolved first frame to the originating nested throw', () => {
		const input = runtimeState();
		const result = withRuntimeThrowLocation(input, [stackFrame]);

		expect(result.events[0]).toMatchObject({
			type: 'function_throw',
			callId: 2,
			throwLocation: {
				file: stackFrame.filename,
				function: stackFrame.function,
				line: stackFrame.lineno,
				column: stackFrame.colno,
				inApp: true,
			},
		});
		expect(result.events[1]).not.toHaveProperty('throwLocation');
		expect(input.events[0]).not.toHaveProperty('throwLocation');
	});

	test('falls back to the escaping call when its originating call was truncated', () => {
		const input = runtimeState();
		input.events = [input.events[1]!];

		const result = withRuntimeThrowLocation(input, [stackFrame]);

		expect(result.events[0]).toMatchObject({
			type: 'function_throw',
			callId: 1,
			throwLocation: { line: 31, column: 13 },
		});
	});

	test('normalizes Windows throw-site paths', () => {
		const input = runtimeState();
		const result = withRuntimeThrowLocation(input, [
			{
				filename: 'src\\submit-create-recipient-form.ts',
				function: 'submitCreateRecipientForm',
				lineno: 24,
				colno: 2,
				in_app: true,
			},
		]);
		expect(result.events[0]).toMatchObject({
			throwLocation: {
				file: 'src/submit-create-recipient-form.ts',
				line: 24,
			},
		});
	});

	test('returns the original state when no stack or throw event is available', () => {
		const input = runtimeState();
		expect(withRuntimeThrowLocation(input, [])).toBe(input);

		const withoutThrow = { ...input, events: [] };
		expect(withRuntimeThrowLocation(withoutThrow, [stackFrame])).toBe(withoutThrow);
	});
});
