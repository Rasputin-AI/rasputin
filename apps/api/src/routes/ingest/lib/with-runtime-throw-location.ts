import { normalizeReplaySourcePath } from '~core/lib/runtime-replay';
import type { RuntimeExecutionState, StackFrame } from '~db/schemas';

type RuntimeEvent = RuntimeExecutionState['events'][number];
type RuntimeThrowEvent = Extract<RuntimeEvent, { type: 'function_throw' }>;

const isErrorReference = (value: unknown): value is { callId: number } => {
	if (!value || typeof value !== 'object') return false;
	const candidate = value as { __rasputin_type?: unknown; callId?: unknown };
	return candidate.__rasputin_type === 'ErrorReference' && typeof candidate.callId === 'number';
};

/**
 * Runtime state and occurrence stacks arrive together, so deriving this on the collector gives the
 * replay UI an exact throw line without adding another stack parse or event scan to customer code.
 */
export const withRuntimeThrowLocation = (
	runtimeState: RuntimeExecutionState,
	stackFrames: StackFrame[],
): RuntimeExecutionState => {
	const firstFrame = stackFrames[0];
	if (!firstFrame) return runtimeState;

	const throwEvents = runtimeState.events.filter(
		(event): event is RuntimeThrowEvent => event.type === 'function_throw',
	);
	const escapingThrow = throwEvents.at(-1);
	if (!escapingThrow) return runtimeState;

	// Nested errors are captured once and referenced as they propagate. Mark the originating call so
	// parent functions are not incorrectly presented as independently throwing from the same line.
	const originatingCallId = isErrorReference(escapingThrow.error)
		? escapingThrow.error.callId
		: escapingThrow.callId;
	const target = throwEvents.find((event) => event.callId === originatingCallId) ?? escapingThrow;
	const events: RuntimeEvent[] = runtimeState.events.map((event) =>
		event === target
			? {
					...event,
					throwLocation: {
						file: normalizeReplaySourcePath(firstFrame.filename),
						...(firstFrame.source ? { source: firstFrame.source } : {}),
						...(firstFrame.function ? { function: firstFrame.function } : {}),
						...(firstFrame.lineno !== undefined ? { line: firstFrame.lineno } : {}),
						...(firstFrame.colno !== undefined ? { column: firstFrame.colno } : {}),
						inApp: firstFrame.in_app,
					},
				}
			: event,
	);

	return { ...runtimeState, events };
};
