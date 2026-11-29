import { SCALE_PLAN } from '../../constants/billing-plans';
import { FUNCTION_TIME_WINDOWS } from '../../constants/function-explorer';
import { MS_PER_DAY } from '../../constants/ms-per-day';
import type { FunctionListRange } from '../../data-types/function-list';

export const resolveFunctionTimeWindow = (
	input: { range: FunctionListRange; from?: string; to?: string },
	now = new Date(),
): { from: Date; to: Date; bucketMinutes: number } | null => {
	const currentMinute = Math.floor(now.getTime() / 60_000) * 60_000;
	const to = input.to ? new Date(input.to) : new Date(currentMinute);
	const config = FUNCTION_TIME_WINDOWS[input.range];
	const maxWindowDays = Math.max(SCALE_PLAN.metricsDailyRetentionDays, config.minutes / 1440);

	if (
		!Number.isFinite(to.getTime()) ||
		to.getTime() > currentMinute ||
		to.getTime() % 60_000 !== 0
	) {
		return null;
	}

	let from: Date;
	if (input.range === 'custom') {
		if (!input.from || !input.to) return null;
		from = new Date(input.from);
	} else if (config.bucketMinutes === 1440) {
		const lastDay = Math.floor((to.getTime() - 1) / MS_PER_DAY) * MS_PER_DAY;
		from = new Date(lastDay - (config.minutes / 1440 - 1) * MS_PER_DAY);
		if (input.from && new Date(input.from).getTime() !== from.getTime()) return null;
	} else {
		from = new Date(to.getTime() - config.minutes * 60_000);
		if (input.from && new Date(input.from).getTime() !== from.getTime()) return null;
	}

	const length = to.getTime() - from.getTime();

	const oldestDay =
		Math.floor(now.getTime() / MS_PER_DAY) * MS_PER_DAY - maxWindowDays * MS_PER_DAY;

	if (
		!Number.isFinite(length) ||
		length <= 0 ||
		length > maxWindowDays * MS_PER_DAY ||
		from.getTime() < oldestDay
	)
		return null;

	if (config.bucketMinutes === 1440) {
		const today = Math.floor(now.getTime() / MS_PER_DAY) * MS_PER_DAY;
		if (from.getTime() % MS_PER_DAY !== 0) return null;
		if (to.getTime() % MS_PER_DAY !== 0 && to.getTime() < today) return null;
	}

	if (Math.ceil(length / (config.bucketMinutes * 60_000)) > Math.max(300, maxWindowDays))
		return null;
	return { from, to, bucketMinutes: config.bucketMinutes };
};
