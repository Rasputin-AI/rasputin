import {
	MAX_EXECUTION_RECORDING_COUNT,
	MAX_EXECUTION_RECORDING_DURATION_MS,
	MIN_EXECUTION_RECORDING_DURATION_MS,
	MINUTE_MS,
} from '~core/constants';

type CaptureSessionLimitsResult =
	| { ok: true; count: number; durationMs: number }
	| { ok: false; countError?: string; durationError?: string };

export const parseCaptureSessionLimits = (
	count: string,
	durationMinutes: string,
): CaptureSessionLimitsResult => {
	const nextCount = Number(count);
	const minutes = Number(durationMinutes);
	const minMinutes = MIN_EXECUTION_RECORDING_DURATION_MS / MINUTE_MS;
	const maxMinutes = MAX_EXECUTION_RECORDING_DURATION_MS / MINUTE_MS;

	const countError =
		!Number.isInteger(nextCount) || nextCount < 1 || nextCount > MAX_EXECUTION_RECORDING_COUNT
			? `Pick between 1 and ${MAX_EXECUTION_RECORDING_COUNT} runs`
			: undefined;

	const durationError =
		!Number.isFinite(minutes) || minutes < minMinutes || minutes > maxMinutes
			? `Give it between ${minMinutes} and ${maxMinutes} minutes`
			: undefined;

	if (countError || durationError) return { ok: false, countError, durationError };
	return { ok: true, count: nextCount, durationMs: minutes * MINUTE_MS };
};
