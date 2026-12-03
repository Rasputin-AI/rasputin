import type { FunctionDetail, FunctionHistoryBucket } from '~core/data-types';

type FunctionHistoryShade = 'missing' | 'zero' | 'value';

export type FunctionHistoryBar = {
	date: Date;
	bucket: FunctionHistoryBucket;
	value: number | null;
	barHeight: number;
	shade: FunctionHistoryShade;
	deployments: Array<{ release: string; first_seen_at: Date }>;
};

type FunctionHistoryChartModel = {
	values: FunctionHistoryBar[];
	yMax: number;
	hasValues: boolean;
};

type FunctionHistoryDeploymentMarker = {
	id: string;
	t: number;
};

export type FunctionHistoryKind = (typeof FUNCTION_HISTORY_KINDS)[number];

export const FUNCTION_HISTORY_KINDS = ['duration', 'calls', 'failures'] as const;

const ZERO_BAR_RATIO = 0.02;

export const functionHistoryKindLabel: Record<FunctionHistoryKind, string> = {
	duration: 'Duration',
	calls: 'Calls',
	failures: 'Failures',
};

export const functionHistoryKindTitle: Record<FunctionHistoryKind, string> = {
	duration: 'Duration',
	calls: 'Calls / minute',
	failures: 'Failure rate',
};

const functionChartCount = (count: string | null): number | null => {
	if (count === null) return null;
	const value = BigInt(count);

	return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
};

const bucketMinutes = (bucket: FunctionHistoryBucket): number =>
	(new Date(bucket.to).getTime() - new Date(bucket.from).getTime()) / 60_000;

const metricValue = (bucket: FunctionHistoryBucket, kind: FunctionHistoryKind): number | null => {
	if (kind === 'calls') {
		const calls = functionChartCount(bucket.started_calls);
		const minutes = bucketMinutes(bucket);
		if (calls === null || minutes <= 0) return null;
		return calls / minutes;
	}

	if (kind === 'duration') return bucket.average_duration_ms;

	return bucket.failure_rate;
};

const shadeFor = (value: number | null): FunctionHistoryShade => {
	if (value === null) return 'missing';
	if (value === 0) return 'zero';
	return 'value';
};

export const buildFunctionHistoryDeployments = (detail: {
	from: Date;
	to: Date;
	deployments: Array<{ id: string; first_seen_at: Date }>;
}): FunctionHistoryDeploymentMarker[] => {
	const from = new Date(detail.from).getTime();
	const to = new Date(detail.to).getTime();
	const span = to - from;
	if (span <= 0) return [];

	const markers: FunctionHistoryDeploymentMarker[] = [];

	for (const deployment of detail.deployments) {
		const at = new Date(deployment.first_seen_at).getTime();
		const t = (at - from) / span;
		if (t < 0 || t > 1) continue;

		markers.push({ id: deployment.id, t });
	}

	return markers;
};

export const buildFunctionHistoryChart = (
	detail: FunctionDetail,
	kind: FunctionHistoryKind,
): FunctionHistoryChartModel => {
	const values: FunctionHistoryBar[] = detail.history.map((bucket) => {
		const value = metricValue(bucket, kind);
		const from = new Date(bucket.from).getTime();
		const to = new Date(bucket.to).getTime();

		return {
			date: new Date(bucket.from),
			bucket,
			value,
			barHeight: 0,
			shade: shadeFor(value),
			deployments: detail.deployments.filter((deployment) => {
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
