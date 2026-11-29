import type { Transaction } from 'kysely';
import type { DB } from '../../..';
import { adjustMetricsStorageBytes } from './adjust-metrics-storage-bytes';

export const subtractMetricsStorageBytes = async (
	trx: Transaction<DB>,
	deltas: readonly { organizationId: string; bytes: number }[],
): Promise<void> => {
	for (const delta of deltas) {
		await adjustMetricsStorageBytes(trx, delta.organizationId, -delta.bytes);
	}
};
