import { describe, expect, test } from 'bun:test';
import type { RuntimeExecutionState } from '~db/schemas';
import { RUNTIME_EXECUTION_STATE_VERSION } from '../../constants/runtime-execution-state-version';
import {
	AGENT_RUNTIME_VALUE_RULES,
	captureProfileExplanation,
	runtimeCaptureCompleteness,
} from './format-capture-profile';
import { MISSING_DURATION_LABEL } from './replay-timing-label';

const profile = (
	source: RuntimeExecutionState['captureProfile']['source'],
): RuntimeExecutionState['captureProfile'] => ({
	source,
	functionBoundaries: source === 'scope-only' ? 'none' : 'full',
	functionValues: source === 'scope-only' ? 'none' : 'full',
	timings: source === 'scope-only' ? 'none' : 'full',
});

describe('captureProfileExplanation', () => {
	test('explains missing function detail without implying values were undefined', () => {
		expect(captureProfileExplanation(profile('scope-only'))).toContain(
			'no functions were instrumented',
		);
		expect(captureProfileExplanation(profile('manual'))).toContain('execution.trace()');
		expect(captureProfileExplanation(profile('automatic'))).toContain(
			'Functions were recorded at their boundaries',
		);
	});

	test('tells agents to show no duration instead of 0', () => {
		expect(captureProfileExplanation({ ...profile('automatic'), timings: 'partial' })).toContain(
			`Show "${MISSING_DURATION_LABEL}", not 0.`,
		);
		expect(AGENT_RUNTIME_VALUE_RULES.join(' ')).toContain(
			`Display "${MISSING_DURATION_LABEL}" or "no timestamp", never 0`,
		);
		expect(AGENT_RUNTIME_VALUE_RULES.join(' ')).toContain(
			'A sampled duration sum is not the total time of every invocation.',
		);
	});

	test('runtimeCaptureCompleteness does not default missing capture to complete when values were selective', () => {
		const base = {
			version: RUNTIME_EXECUTION_STATE_VERSION,
			captureProfile: profile('automatic'),
			executionId: 'exec',
			startedAt: '2026-01-01T00:00:00.000Z',
			durationMs: 1,
			execution: { kind: 'http' as const },
			functions: [],
			events: [],
		};
		expect(runtimeCaptureCompleteness(base)).toBe('complete');
		expect(
			runtimeCaptureCompleteness({
				...base,
				captureProfile: { ...profile('automatic'), functionValues: 'selective' },
			}),
		).toBe('partial');
		expect(
			runtimeCaptureCompleteness({
				...base,
				captureProfile: { ...profile('automatic'), functionValues: 'none' },
				capture: { completeness: 'partial', reason: 'values_off' },
			}),
		).toBe('partial');
	});
});
