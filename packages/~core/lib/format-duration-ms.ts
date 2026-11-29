const formatTrimmed = (value: number, maxFractionDigits: number): string => {
	const factor = 10 ** maxFractionDigits;
	const rounded = Math.round(value * factor) / factor;
	return String(rounded);
};

export const formatDurationMs = (ms: number): string => {
	if (!Number.isFinite(ms) || ms < 0) return '—';
	if (ms === 0) return '0ns';
	if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
	if (ms >= 1) return `${formatTrimmed(ms, 3)}ms`;
	if (ms >= 0.001) return `${formatTrimmed(ms * 1000, 1)}µs`;
	const ns = ms * 1_000_000;
	if (ns < 1) return '<1ns';
	return `${Math.round(ns)}ns`;
};
