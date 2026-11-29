import type { StackFrame } from '~db/schemas';
import type { Environment } from '~db/schemas/schema-primitives';

/** Count-only ingest payload — identity fields match {@link IngestEvent}. */
export type IngestSummary = {
	count: number;
	window_start: string;
	window_end: string;
	type: string;
	message: string;
	stack_frames: StackFrame[];
	code?: string | null;
	environment: Environment;
	origin: 'server';
	resolution: 'exact' | 'partial' | 'none';
	release: string;
	grouping_ref?: string;
	request?: {
		method?: string | null;
		route?: string | null;
	};
};
