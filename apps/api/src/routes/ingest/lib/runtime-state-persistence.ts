import type { RuntimeExecutionState } from '~db/schemas';

const utf8 = new TextEncoder();

/**
 * Keep commonly queried recorder health signals outside the JSON event tree. This lets production
 * overhead and truncation dashboards aggregate typed columns without repeatedly parsing large
 * runtime-state payloads.
 */
export const runtimeStatePersistenceMetrics = (state: RuntimeExecutionState) => ({
	schema_version: state.version,
	execution_id: state.executionId,
	execution_kind: state.execution.kind,
	execution_duration_ms: state.durationMs ?? 0,
	recorder_inline_wall_time_ms: state.recorder?.inlineWallTimeMs ?? null,
	event_count: state.events.length,
	state_bytes: utf8.encode(JSON.stringify(state)).byteLength,
	events_truncated: state.truncated !== undefined,
	truncated_events_dropped: state.truncated?.eventsDropped ?? 0,
	capture_completeness: state.capture?.completeness ?? ('complete' as const),
	capture_reason: state.capture?.reason ?? null,
	values_dropped_by_memory_budget: state.capture?.valuesDropped ?? 0,
	events_dropped_by_memory_budget: state.capture?.eventsDropped ?? 0,
});
