import { formatDurationMs } from '../format-duration-ms';

export const MISSING_DURATION_LABEL = 'no duration';
export const MISSING_DURATION_TOOLTIP =
	'This call was not timed. That does not mean it took no time.';
export const MISSING_DURATION_SAMPLED_TOOLTIP =
	'Duration sampling skipped this call. That does not mean it took no time.';

export const replayCallTimingLabel = (
	durationMs: number | undefined,
	outcome: 'open' | 'return' | 'throw',
): string | null => {
	if (durationMs != null) return formatDurationMs(durationMs);
	if (outcome === 'open') return null;
	return MISSING_DURATION_LABEL;
};

export const replaySuppressedTimingLabel = (node: {
	suppressedCallCount: number;
	sampledDurationCount?: number;
	sampledDurationMs?: number;
	totalDurationMs?: number;
}): string => {
	if (node.totalDurationMs != null) return formatDurationMs(node.totalDurationMs);
	if (
		node.sampledDurationCount != null &&
		node.sampledDurationCount > 0 &&
		node.sampledDurationMs != null
	) {
		return `${formatDurationMs(node.sampledDurationMs)} across ${node.sampledDurationCount} of ${node.suppressedCallCount}`;
	}
	return MISSING_DURATION_LABEL;
};
