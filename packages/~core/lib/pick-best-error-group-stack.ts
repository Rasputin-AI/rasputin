import type { FrameResolution, StackFrame } from '~db/schemas';
import type { Environment } from '~db/schemas/schema-primitives';
import { compareNewestFirst } from '~utils/date';

type ErrorGroupStackOccurrence = {
	id: string;
	environment: Environment;
	release: string;
	resolution: FrameResolution | null;
	occurred_at: Date;
	stack_frames: StackFrame[];
};

type PickBestErrorGroupStackOptions = {
	regressedAt?: Date | null;
};

type PickedErrorGroupStack = {
	occurrence_id: string;
	throw_frame_index: number;
	release: string;
	frames: StackFrame[];
	environment: Environment;
	resolution: FrameResolution | null;
	occurred_at: Date;
	is_latest: boolean;
	is_cycle_scoped: boolean;
	used_fallback: boolean;
};

const resolutionRank = (resolution: FrameResolution | null): number => {
	if (resolution === 'exact') return 0;
	if (resolution === 'partial') return 1;
	return 2;
};

const pickThrowFrameIndex = (frames: StackFrame[]): number => {
	const inAppIndex = frames.findIndex((frame) => frame.in_app);
	return inAppIndex === -1 ? 0 : inAppIndex;
};

export const pickBestErrorGroupStack = (
	occurrences: ErrorGroupStackOccurrence[],
	options: PickBestErrorGroupStackOptions = {},
): PickedErrorGroupStack | null => {
	if (occurrences.length === 0) return null;

	const regressedAt = options.regressedAt ?? null;
	let usedFallback = false;
	let candidates = occurrences;

	if (regressedAt) {
		candidates = occurrences.filter((occurrence) => occurrence.occurred_at >= regressedAt);
		if (candidates.length === 0) {
			candidates = occurrences;
			usedFallback = true;
		}
	}

	const byOccurredAt = compareNewestFirst('occurred_at');
	const latest = [...occurrences].sort(byOccurredAt)[0];

	const best = [...candidates].sort((a, b) => {
		const byResolution = resolutionRank(a.resolution) - resolutionRank(b.resolution);
		if (byResolution !== 0) return byResolution;
		return byOccurredAt(a, b);
	})[0];

	if (!best || !latest) return null;

	return {
		occurrence_id: best.id,
		throw_frame_index: pickThrowFrameIndex(best.stack_frames),
		release: best.release,
		frames: best.stack_frames,
		environment: best.environment,
		resolution: best.resolution,
		occurred_at: best.occurred_at,
		is_latest: best.id === latest.id,
		is_cycle_scoped: Boolean(regressedAt) && !usedFallback,
		used_fallback: usedFallback,
	};
};
