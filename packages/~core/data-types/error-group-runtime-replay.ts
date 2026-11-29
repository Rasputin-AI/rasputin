import type { RuntimeExecutionState } from '~db/schemas';

export type ErrorGroupRuntimeReplaySchema = {
	runtime_state: RuntimeExecutionState | null;
	reason: string | null;
};
