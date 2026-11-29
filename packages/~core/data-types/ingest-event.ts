import type { RuntimeExecutionState, StackFrame } from '~db/schemas';
import type { Environment } from '~db/schemas/schema-primitives';

/**
 * Wire payload for one error occurrence.
 *
 * stack_frames[0] must be the frame for the line that actually threw
 * (e.g. the `throw new Error(...)` call), matching Node/Chrome Error.stack
 * order. Later frames are the callers that led there (frames[1], frames[2], …).
 * SDKs must normalize to this before sending — fingerprinting reads "top N"
 * frames starting at index 0, so a reversed array silently groups wrong.
 */
export type IngestEvent = {
	type: string; // Error.name — "TypeError", "Error", "string" for throw "boom"
	message: string; // Error.message (or String(thrown))
	stack_frames: StackFrame[];
	code?: string | null;
	occurred_at: string; // ISO timestamptz
	environment: Environment;
	origin: 'server';
	/** Whether stack frames were source-map resolved before send. */
	resolution: 'exact' | 'partial' | 'none';
	release: string; // commit SHA
	request?: {
		// omit entirely when there is no HTTP context
		method?: string | null;
		route?: string | null; // pattern if known ("/users/:id"), else path
		status?: number | null;
	};
	/** Bounded runtime state captured at the point this error was thrown. */
	runtime_state?: RuntimeExecutionState;
	/** Opaque UUID minted by the SDK for a burst bucket; mapped after semantic assign-or-create. */
	grouping_ref?: string;
};
