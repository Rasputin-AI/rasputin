import type { FunctionHistoryKind } from '../../functions/lib/build-function-history';
import {
	formatFunctionCount,
	formatFunctionDuration,
	formatFunctionFailureRate,
	formatMeasuredExecutionsTooltip,
} from '../../functions/lib/format-function-metrics';
import type { ExecutionHistoryBar } from './build-execution-history';

const compactNumber = new Intl.NumberFormat(undefined, {
	notation: 'compact',
	maximumFractionDigits: 1,
});

type ExecutionHistoryTooltipRow = {
	label: string;
	value: string;
	span?: boolean;
};

export const executionHistoryTooltipRows = (
	bar: ExecutionHistoryBar,
	kind: FunctionHistoryKind,
): ExecutionHistoryTooltipRow[] => {
	if (kind === 'calls') {
		return [
			{
				label: 'Calls / minute',
				value: bar.value === null ? '—' : compactNumber.format(bar.value),
			},
			{ label: 'Total calls', value: formatFunctionCount(bar.bucket.started_executions) },
		];
	}

	if (kind === 'duration') {
		const hint = formatMeasuredExecutionsTooltip(bar.bucket.duration_sample_count);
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
		];
	}

	return [
		{ label: 'Failure rate', value: formatFunctionFailureRate(bar.bucket.failure_rate) },
		{ label: 'Failed calls', value: formatFunctionCount(bar.bucket.failed_executions) },
		{ label: 'Completed calls', value: formatFunctionCount(bar.bucket.completed_executions) },
	];
};
