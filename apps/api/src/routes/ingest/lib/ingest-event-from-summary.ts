import type { IngestEvent, IngestSummary } from '~core/data-types';

/** Map summary identity fields onto an event so both share createFingerprint. */
export const ingestEventFromSummary = (summary: IngestSummary): IngestEvent => ({
	type: summary.type,
	message: summary.message,
	stack_frames: summary.stack_frames,
	environment: summary.environment,
	origin: summary.origin,
	occurred_at: summary.window_end,
	release: summary.release,
	resolution: summary.resolution,
	...(summary.code !== undefined ? { code: summary.code } : {}),
	...(summary.grouping_ref !== undefined ? { grouping_ref: summary.grouping_ref } : {}),
	...(summary.request !== undefined ? { request: summary.request } : {}),
});
