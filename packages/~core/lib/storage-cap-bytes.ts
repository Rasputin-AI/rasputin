import { GIB_BYTES, STORAGE_OVERAGE_USD_PER_GB_MONTH } from '../constants';

export const storageCapBytes = (input: {
	includedBytes: number;
	entitled: boolean;
	spendLimitUsd: number | null;
}): number | null => {
	if (!input.entitled) return input.includedBytes;
	if (input.spendLimitUsd == null) return null;

	return (
		input.includedBytes +
		Math.floor((input.spendLimitUsd / STORAGE_OVERAGE_USD_PER_GB_MONTH) * GIB_BYTES)
	);
};
