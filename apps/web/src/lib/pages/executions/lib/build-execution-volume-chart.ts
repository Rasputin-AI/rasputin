import type { ExecutionTypeMetrics } from '~core/data-types';
import { formatUtcShortDate, isUtcSameDay } from '~utils/date';
import { formatFunctionCount } from '../../functions/lib/format-function-metrics';

const GHOST_BAR_HEIGHT = 1;

type ExecutionVolumeShade = 'ghost' | 'volume';

type ExecutionVolumeBar = {
	date: Date;
	value: number;
	barHeight: number;
	shade: ExecutionVolumeShade;
	tooltip: string;
};

export type ExecutionVolumeChart = {
	values: ExecutionVolumeBar[];
	startLabel: string;
	middleLabel: string;
	endLabel: string;
};

const chartCount = (count: string | null): number | null => {
	if (count === null) return null;
	const value = BigInt(count);
	return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
};

const formatBucketWhen = (from: Date, bucketMinutes: number): string => {
	if (bucketMinutes === 1440) return formatUtcShortDate(from);
	if (bucketMinutes >= 60) {
		return from.toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	return from.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
};

const formatBarTooltip = (from: Date, count: number | null, bucketMinutes: number): string => {
	const when = formatBucketWhen(from, bucketMinutes);
	if (count === null) return `${when} · No execution data`;
	if (count === 0) return `${when} · 0 executions`;
	return `${when} · ${formatFunctionCount(String(count))} executions`;
};

const formatAxisLabel = (date: Date, bucketMinutes: number, now: Date, isEnd: boolean): string => {
	if (bucketMinutes === 1440) {
		if (isEnd && isUtcSameDay(date, now)) return 'Today';
		return formatUtcShortDate(date);
	}

	return formatBucketWhen(date, bucketMinutes);
};

export const buildExecutionVolumeChart = (
	metrics: ExecutionTypeMetrics,
	now: Date = new Date(),
): ExecutionVolumeChart => {
	const values: ExecutionVolumeBar[] = metrics.history.map((bucket) => {
		const count = chartCount(bucket.started_executions);
		const date = new Date(bucket.from);

		return {
			date,
			value: count ?? 0,
			barHeight: count && count > 0 ? count : GHOST_BAR_HEIGHT,
			shade: count && count > 0 ? 'volume' : 'ghost',
			tooltip: formatBarTooltip(date, count, metrics.bucket_minutes),
		};
	});

	const start = values[0];
	const end = values[values.length - 1];
	const middle = values[Math.floor((values.length - 1) / 2)];

	return {
		values,
		startLabel: start ? formatAxisLabel(start.date, metrics.bucket_minutes, now, false) : '',
		middleLabel: middle ? formatAxisLabel(middle.date, metrics.bucket_minutes, now, false) : '',
		endLabel: end ? formatAxisLabel(end.date, metrics.bucket_minutes, now, true) : '',
	};
};
