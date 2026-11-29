import type { RuntimeExecutionState } from '~db/schemas';
import { MISSING_DURATION_LABEL } from './replay-timing-label';

type CaptureProfile = RuntimeExecutionState['captureProfile'];

export const captureProfileExplanation = (profile: CaptureProfile): string | null => {
	if (profile.source === 'scope-only') {
		return 'This execution was recorded, but no functions were instrumented. Locals and call arguments are unavailable.';
	}
	if (profile.source === 'manual') {
		return 'Only functions wrapped with execution.trace() were recorded. Locals inside untraced functions are unavailable.';
	}

	const boundaries =
		profile.functionBoundaries === 'none'
			? null
			: 'Functions were recorded at their boundaries. Locals that were not captured as arguments or returns are unavailable.';

	const timings =
		profile.timings === 'full'
			? null
			: profile.timings === 'none'
				? `No call durations were measured. Calls show "${MISSING_DURATION_LABEL}", not 0.`
				: `Some calls have no duration because they were not timed. Show "${MISSING_DURATION_LABEL}", not 0.`;

	return [boundaries, timings].filter((line) => line != null).join(' ') || null;
};

export const runtimeCaptureCompleteness = (
	state: RuntimeExecutionState,
): 'complete' | 'partial' => {
	if (state.capture?.completeness === 'partial' || state.capture?.completeness === 'unavailable') {
		return 'partial';
	}
	if ((state.truncated?.eventsDropped ?? 0) > 0) return 'partial';
	if (state.captureProfile.functionValues !== 'full') return 'partial';
	if (state.captureProfile.functionBoundaries !== 'full') return 'partial';
	if (state.captureProfile.timings !== 'full') return 'partial';
	return 'complete';
};

export const AGENT_RUNTIME_VALUE_RULES = [
	'Unavailable does not mean JavaScript undefined.',
	'Partial values must not be used to infer missing content.',
	'Absence of a captured value is not evidence that it was undefined.',
	'Inferred or throw-time reconstructed calls are not directly observed.',
	`A missing duration or timestamp was not measured. Display "${MISSING_DURATION_LABEL}" or "no timestamp", never 0, and never copy another call's time.`,
	'A sampled duration sum is not the total time of every invocation.',
] as const;
