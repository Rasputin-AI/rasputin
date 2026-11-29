const countFormat = new Intl.NumberFormat('en-US');
const rateFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const callsPerExecutionFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export const CALLS_PER_EXECUTION_TOOLTIP =
	'Function calls divided by execution starts in the selected period, including executions that skip this function.';

export const formatFunctionDuration = (milliseconds: number | null, overflow = false): string => {
	if (milliseconds === null) return '—';
	if (milliseconds > 0 && milliseconds < 0.01) return '<0.01 ms';

	const value =
		milliseconds >= 1000
			? `${rateFormat.format(milliseconds / 1000)} s`
			: `${rateFormat.format(milliseconds)} ms`;

	return overflow ? `>${value}` : value;
};

export const formatMeasuredCallsTooltip = (sampleCount: string | null): string | undefined => {
	if (sampleCount === null) return undefined;
	if (sampleCount === '0') return 'No duration measurements';
	return `Based on ${countFormat.format(BigInt(sampleCount))} measured calls.`;
};

export const formatMeasuredExecutionsTooltip = (sampleCount: string | null): string | undefined => {
	if (sampleCount === null) return undefined;
	if (sampleCount === '0') return 'No duration measurements';
	return `Based on ${countFormat.format(BigInt(sampleCount))} measured executions.`;
};

export const formatCallsPerExecution = (value: number | null): string => {
	if (value === null) return '—';
	if (value > 0 && value < 0.1) return '<0.1';
	return callsPerExecutionFormat.format(value);
};

export const formatFunctionCount = (count: string | null): string =>
	count === null ? '—' : countFormat.format(BigInt(count));

export const formatFunctionFailureRate = (rate: number | null): string => {
	if (rate === null) return '—';
	if (rate > 0 && rate < 0.01) return '<0.01%';
	return `${rateFormat.format(rate)}%`;
};
