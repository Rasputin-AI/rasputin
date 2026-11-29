import type { FunctionDetail } from '~core/data-types';

export const functionChartCount = (count: string | null): number | null => {
	if (count === null) return null;
	const value = BigInt(count);

	return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
};

export const buildFunctionHistory = (detail: FunctionDetail) =>
	detail.history.map((bucket) => {
		const calls = functionChartCount(bucket.started_calls);

		return {
			date: new Date(bucket.from),
			bucket,
			calls:
				calls === null
					? null
					: calls / ((new Date(bucket.to).getTime() - new Date(bucket.from).getTime()) / 60_000),
			p50: bucket.p50_overflow ? null : bucket.p50_duration_ms,
			p95: bucket.p95_overflow ? null : bucket.p95_duration_ms,
			failure_rate: bucket.failure_rate,
		};
	});
