import type { FunctionHistoryBar, FunctionHistoryKind } from './build-function-history';
import {
	formatFunctionCount,
	formatFunctionDuration,
	formatFunctionFailureRate,
	formatMeasuredCallsTooltip,
} from './format-function-metrics';
import { formatFunctionDeploymentTime } from './format-function-window';

const compactNumber = new Intl.NumberFormat(undefined, {
	notation: 'compact',
	maximumFractionDigits: 1,
});

type FunctionHistoryTooltipRow = {
	label: string;
	value: string;
	span?: boolean;
};

const formatAxisDuration = (milliseconds: number): string => {
	if (milliseconds < 0.01) {
		const microseconds = milliseconds * 1000;
		if (microseconds > 0 && microseconds < 0.1) return '<0.1 µs';
		return `${microseconds < 10 ? microseconds.toFixed(1) : Math.round(microseconds)} µs`;
	}

	return formatFunctionDuration(milliseconds);
};

export const formatFunctionHistoryAxisValue = (
	value: number,
	kind: FunctionHistoryKind,
): string => {
	if (value === 0) return '';
	if (kind === 'duration') return formatAxisDuration(value);
	if (kind === 'failures') return `${compactNumber.format(value)}%`;
	return compactNumber.format(value);
};

export const functionHistoryTooltipRows = (
	bar: FunctionHistoryBar,
	kind: FunctionHistoryKind,
): FunctionHistoryTooltipRow[] => {
	const deploys = bar.deployments.map((deployment) => ({
		label: `Deploy ${deployment.release.slice(0, 7)}`,
		value: formatFunctionDeploymentTime(deployment.first_seen_at),
	}));

	if (kind === 'calls') {
		return [
			{
				label: 'Calls / minute',
				value: bar.value === null ? '—' : compactNumber.format(bar.value),
			},
			{ label: 'Total calls', value: formatFunctionCount(bar.bucket.started_calls) },
			...deploys,
		];
	}

	if (kind === 'duration') {
		const hint = formatMeasuredCallsTooltip(bar.bucket.duration_sample_count);
		return [
			{ label: 'Average', value: formatFunctionDuration(bar.bucket.average_duration_ms) },
			{
				label: 'p50 ≈',
				value: formatFunctionDuration(bar.bucket.p50_duration_ms, bar.bucket.p50_overflow),
			},
			{
				label: 'p95 ≈',
				value: formatFunctionDuration(bar.bucket.p95_duration_ms, bar.bucket.p95_overflow),
			},
			...(hint ? [{ label: hint, value: '', span: true }] : []),
			...deploys,
		];
	}

	return [
		{ label: 'Failure rate', value: formatFunctionFailureRate(bar.bucket.failure_rate) },
		{ label: 'Failed calls', value: formatFunctionCount(bar.bucket.failed_calls) },
		{ label: 'Completed calls', value: formatFunctionCount(bar.bucket.completed_calls) },
		...deploys,
	];
};
