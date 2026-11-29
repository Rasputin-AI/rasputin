import { TABLES } from '~core/constants';
import { db } from '~db';
import {
	PRUNE_ARTIFACTS_PROTECTED_PREVIOUS_COUNT,
	PRUNE_ARTIFACTS_TTL_MS,
} from './retention-config';

export const expiredSupersededIds = async (now: Date, limit: number): Promise<string[]> => {
	const ageCutoff = new Date(now.getTime() - PRUNE_ARTIFACTS_TTL_MS);
	const previousRecency = 1 + PRUNE_ARTIFACTS_PROTECTED_PREVIOUS_COUNT;

	// Newest always stays. The previous row stays until the newest is past TTL
	// so a recently superseded release can still be looked up. Older leftovers
	// expire on their own created_at.
	const ranked = db
		.selectFrom(TABLES.InstrumentationManifest)
		.select((eb) => [
			'id',
			'created_at',
			eb.fn
				.agg<number>('row_number')
				.over((ob) =>
					ob.partitionBy('project_id').orderBy('created_at', 'desc').orderBy('id', 'desc'),
				)
				.as('recency'),
			eb.fn
				.max<Date>('created_at')
				.over((ob) => ob.partitionBy('project_id'))
				.as('newest_created_at'),
		])
		.as('ranked');

	const expired = await db
		.selectFrom(ranked)
		.select('id')
		.where('created_at', '<', ageCutoff)
		.where('recency', '>', 1)
		.where((eb) =>
			eb.or([eb('recency', '>', previousRecency), eb('newest_created_at', '<', ageCutoff)]),
		)
		.limit(limit)
		.execute();

	return expired.map((row) => row.id);
};
