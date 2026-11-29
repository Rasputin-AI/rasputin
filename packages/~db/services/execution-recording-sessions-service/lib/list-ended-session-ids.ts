import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { loadRecordingRetentionBuckets } from '../../organization-usage-service/lib/load-recording-retention-buckets';

export const listEndedSessionIds = async (
	trx: Transaction<DB>,
	input: { limit: number; now?: Date },
) => {
	const ids: string[] = [];

	for (const { organizationIds, cutoff } of await loadRecordingRetentionBuckets(trx, input.now)) {
		if (ids.length >= input.limit || organizationIds.length === 0) continue;

		const rows = await trx
			.selectFrom(TABLES.ExecutionRecordingSession)
			.select('id')
			.where('organization_id', 'in', organizationIds)
			.where('status', 'in', ['cancelled', 'expired', 'complete'])
			.where('expires_at', '<', cutoff)
			.orderBy('expires_at', 'asc')
			.limit(input.limit - ids.length)
			.execute();

		ids.push(...rows.map((row) => row.id));
	}

	return ids;
};
