type FormatNumberOptions = {
	locale?: string | string[];
} & Intl.NumberFormatOptions;

export const median = (values: number[]): number => {
	if (values.length === 0) return 0;

	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);

	if (sorted.length % 2 !== 0) {
		const value = sorted.at(mid);
		return value ?? 0;
	}

	const lower = sorted.at(mid - 1);
	const upper = sorted.at(mid);
	if (lower === undefined || upper === undefined) return 0;

	return (lower + upper) / 2;
};

export const hoursSince = (from: Date, to: Date): number => {
	return (to.getTime() - from.getTime()) / (1000 * 60 * 60);
};

export const formatNumber = (
	value: number,
	{ locale = 'en-AE', ...options }: FormatNumberOptions = {},
) => {
	return new Intl.NumberFormat(locale, options).format(value);
};

/** Percent change from `previous` to `next`, rounded to `precision` decimal places. */
export const percentChange = (previous: number, next: number, precision = 4): number => {
	return Number((((next - previous) / previous) * 100).toFixed(precision));
};

export const coerceFiniteNumber = (value: unknown): number | null => {
	if (value == null) {
		return null;
	}

	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
};
