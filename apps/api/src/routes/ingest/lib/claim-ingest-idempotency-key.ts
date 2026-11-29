import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';

const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

export const claimIngestIdempotencyKey = async (
	trx: Transaction<DB>,
	key: string,
): Promise<boolean> => {
	if (key.length === 0 || key.length > MAX_IDEMPOTENCY_KEY_LENGTH) return true;

	// Insert-or-ignore: a timeout after commit replays the same key; skip the bump.
	const inserted = await trx
		.insertInto(TABLES.IngestIdempotencyKey)
		.values({ key })
		.onConflict((oc) => oc.column('key').doNothing())
		.returning('key')
		.executeTakeFirst();

	return inserted !== undefined;
};
