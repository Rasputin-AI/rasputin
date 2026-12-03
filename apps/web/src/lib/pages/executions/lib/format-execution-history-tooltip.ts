import type { FunctionHistoryKind } from '../../functions/lib/build-function-history';
import {
	formatFunctionCount,
	formatFunctionDuration,
	formatFunctionFailureRate,
	formatMeasuredExecutionsTooltip,
} from '../../functions/lib/format-function-metrics';
import { formatFunctionDeploymentTime } from '../../functions/lib/format-function-window';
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
			{ label: 'Total calls', value: formatFunctionCount(bar.bucket.started_executions) },
			...deploys,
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
			...deploys,
		];
	}

	return [
		{ label: 'Failure rate', value: formatFunctionFailureRate(bar.bucket.failure_rate) },
		{ label: 'Failed calls', value: formatFunctionCount(bar.bucket.failed_executions) },
		{ label: 'Completed calls', value: formatFunctionCount(bar.bucket.completed_executions) },
		...deploys,
	];
};
