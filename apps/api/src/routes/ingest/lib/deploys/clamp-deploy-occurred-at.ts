/**
 * Floor for client clocks far in the past. Fine for v1 (SDK flushes ~30s); will
 * distort delayed retry drains or future replay/backfill older than this window.
 */
const MAX_PAST_SKEW_MS = 60 * 60 * 1000;

/** Bounds client occurred_at so skew cannot poison tip-age / first_seen_at. */
export const clampDeployOccurredAt = (at: Date, now: Date): Date => {
	if (at > now) return now;
	if (now.getTime() - at.getTime() > MAX_PAST_SKEW_MS) {
		return new Date(now.getTime() - MAX_PAST_SKEW_MS);
	}
	return at;
};
