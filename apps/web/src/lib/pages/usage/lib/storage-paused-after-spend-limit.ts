import type { OrganizationUsageSchema } from '~core/data-types';
import { storageCapBytes } from '~core/lib/storage-cap-bytes';

export const storagePausedAfterSpendLimit = (
	usage: Pick<OrganizationUsageSchema, 'storageIncludedBytes' | 'storageUsedBytes' | 'entitled'>,
	spendLimitUsd: number | null,
): boolean => {
	const cap = storageCapBytes({
		includedBytes: usage.storageIncludedBytes,
		entitled: usage.entitled,
		spendLimitUsd,
	});

	if (cap == null) return false;

	return usage.storageUsedBytes >= cap;
};
