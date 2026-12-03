import type { ExecutionMetricHistoryBucket, ExecutionTypeMetrics } from '~core/data-types';
import type { FunctionHistoryKind } from '../../functions/lib/build-function-history';

type ExecutionHistoryShade = 'missing' | 'zero' | 'value';

export type ExecutionHistoryBar = {
	date: Date;
	bucket: ExecutionMetricHistoryBucket;
	value: number | null;
	barHeight: number;
	shade: ExecutionHistoryShade;
	deployments: Array<{ release: string; first_seen_at: Date }>;
};

type ExecutionHistoryChartModel = {
	values: ExecutionHistoryBar[];
	yMax: number;
	hasValues: boolean;
};

const ZERO_BAR_RATIO = 0.02;

const chartCount = (count: string | null): number | null => {
	if (count === null) return null;
	const value = BigInt(count);
	return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
};

const bucketMinutes = (bucket: ExecutionMetricHistoryBucket): number =>
	(new Date(bucket.to).getTime() - new Date(bucket.from).getTime()) / 60_000;

const metricValue = (
	bucket: ExecutionMetricHistoryBucket,
	kind: FunctionHistoryKind,
): number | null => {
	if (kind === 'calls') {
		const calls = chartCount(bucket.started_executions);
		const minutes = bucketMinutes(bucket);
		if (calls === null || minutes <= 0) return null;
		return calls / minutes;
	}

	if (kind === 'duration') return bucket.average_duration_ms;

	return bucket.failure_rate;
};

const shadeFor = (value: number | null): ExecutionHistoryShade => {
	if (value === null) return 'missing';
	if (value === 0) return 'zero';
	return 'value';
};

export const buildExecutionHistoryChart = (
	metrics: ExecutionTypeMetrics,
	kind: FunctionHistoryKind,
): ExecutionHistoryChartModel => {
	const values: ExecutionHistoryBar[] = metrics.history.map((bucket) => {
		const value = metricValue(bucket, kind);
		const from = new Date(bucket.from).getTime();
		const to = new Date(bucket.to).getTime();

		return {
			date: new Date(bucket.from),
			bucket,
			value,
			barHeight: 0,
			shade: shadeFor(value),
			deployments: metrics.deployments.filter((deployment) => {
				const at = new Date(deployment.first_seen_at).getTime();
				return at >= from && at < to;
			}),
		};
	});

	const measured = values
		.map((bar) => bar.value)
		.filter((value): value is number => value !== null);

	const yMax = Math.max(0, ...measured);
	const domainMax = yMax > 0 ? yMax : 1;
	const zeroHeight = domainMax * ZERO_BAR_RATIO;

	for (const bar of values) {
		if (bar.shade === 'value' && bar.value !== null) bar.barHeight = bar.value;
		else if (bar.shade === 'zero') bar.barHeight = zeroHeight;
		else bar.barHeight = 0;
	}

	return {
		values,
		yMax: domainMax,
		hasValues: measured.length > 0,
	};
};
