// Prune
export const PRUNE_INTERVAL_SECONDS = 60 * 60 * 24; // 24 hours

// Agent claim loop
export const INVESTIGATION_STALE_MINUTES = 20;
export const MAX_INVESTIGATION_STALE_RETRIES = 3;
export const FIX_ATTEMPT_STALE_MINUTES = 3;
export const MAX_FIX_ATTEMPT_STALE_RETRIES = 1;

// Triage settings
export const TOP_FRAME_COUNT = 4;
export const TRIAGE_TEMPERATURE = 0.1;
export const TRIAGE_HEADLINE_MAX_OUTPUT_TOKENS = 8192;
export const TRIAGE_BATCH_LIMIT = 100;
export const JEV_CONTEXT_WINDOW_TOKENS = 32_000;
export const TRIAGE_JEV_TIMEOUT_MS = 30_000;
