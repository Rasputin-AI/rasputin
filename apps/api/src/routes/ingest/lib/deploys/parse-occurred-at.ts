/** Invalid client timestamps fall back to now so tip-age math never sees NaN. */
export const parseOccurredAt = (raw: string, now = new Date()): Date => {
	const at = new Date(raw);
	return Number.isNaN(at.getTime()) ? now : at;
};

/**
 * Future clocks are always wrong (esp. browsers). Past timestamps are legitimate
 * (buffered batches) and must stay — only clamp forward skew for storage.
 */
export const clampFutureOccurredAt = (at: Date, now = new Date()): Date => {
	return at > now ? now : at;
};
