import { GIB_BYTES, HOUR_MS, STORAGE_OVERAGE_USD_PER_GB_MONTH } from '../constants';
import { roundUsd } from './round-usd';

export const storageOverageUsd = (
	samples: readonly { usedBytes: number; includedBytes: number }[],
): number => {
	if (samples.length === 0) return 0;

	const averageOverageBytes =
		samples.reduce((sum, sample) => sum + Math.max(0, sample.usedBytes - sample.includedBytes), 0) /
		samples.length;

	return roundUsd((averageOverageBytes / GIB_BYTES) * STORAGE_OVERAGE_USD_PER_GB_MONTH);
};

export const storageOverageUsdForPeriod = (
	samples: readonly { usedBytes: number; includedBytes: number }[],
	from: Date,
	to: Date,
): number => {
	const periodHours = (to.getTime() - from.getTime()) / HOUR_MS;
	if (periodHours <= 0 || samples.length === 0) return 0;

	const overageGbHours = samples.reduce(
		(sum, sample) => sum + Math.max(0, sample.usedBytes - sample.includedBytes) / GIB_BYTES,
		0,
	);

	return roundUsd((overageGbHours / periodHours) * STORAGE_OVERAGE_USD_PER_GB_MONTH);
};

export const capStorageOverageUsd = (overageUsd: number, spendLimitUsd: number | null): number => {
	if (spendLimitUsd == null) return overageUsd;
	return roundUsd(Math.min(overageUsd, spendLimitUsd));
};
