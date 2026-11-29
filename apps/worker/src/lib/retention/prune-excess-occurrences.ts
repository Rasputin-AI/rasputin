import { sql } from 'kysely';
import { OCCURRENCE_EXEMPLAR_CAP, TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { PRUNE_OCCURRENCES_BATCH_LIMIT } from './retention-config';

const deleteExcessOccurrenceBatch = async (): Promise<number> => {
	const overflowing = db
		.selectFrom(
			db
				.selectFrom(TABLES.Occurrence)
				.select((eb) => ['error_group_id', eb.fn.countAll<number>().as('n')])
				.groupBy('error_group_id')
				.as('grouped'),
		)
		.select('error_group_id')
		.where('n', '>', OCCURRENCE_EXEMPLAR_CAP)
		.as('overflowing');

	const envRanked = db
		.selectFrom(`${TABLES.Occurrence} as o`)
		.innerJoin(overflowing, 'overflowing.error_group_id', 'o.error_group_id')
		.select((eb) => [
			'o.id',
			'o.error_group_id',
			'o.occurred_at',
			eb.fn
				.agg<number>('row_number')
				.over((ob) =>
					ob
						.partitionBy(['o.error_group_id', 'o.environment'])
						.orderBy('o.occurred_at', 'asc')
						.orderBy('o.id', 'asc'),
				)
				.as('env_rn'),
		])
		.as('env_ranked');

	const ranked = db
		.selectFrom(envRanked)
		.select((eb) => [
			'id',
			eb.fn
				.agg<number>('row_number')
				.over((ob) =>
					ob
						.partitionBy('error_group_id')
						.orderBy(sql`CASE WHEN env_rn = 1 THEN 0 ELSE 1 END`)
						.orderBy('occurred_at', 'asc')
						.orderBy('id', 'asc'),
				)
				.as('rn'),
		])
		.as('ranked');

	const extras = await db
		.selectFrom(ranked)
		.select('id')
		.where('rn', '>', OCCURRENCE_EXEMPLAR_CAP)
		.limit(PRUNE_OCCURRENCES_BATCH_LIMIT)
		.execute();

	if (extras.length === 0) return 0;

	const result = await db
		.deleteFrom(TABLES.Occurrence)
		.where(
			'id',
			'in',
			extras.map((row) => row.id),
		)
		.executeTakeFirst();

	return Number(result.numDeletedRows ?? extras.length);
};

export const pruneExcessOccurrences = async (contextId: string): Promise<number> => {
	logger.debug('Pruning excess occurrences', contextId);

	let deleted = 0;
	for (;;) {
		const batch = await deleteExcessOccurrenceBatch();
		deleted += batch;
		if (batch < PRUNE_OCCURRENCES_BATCH_LIMIT) break;
	}

	if (deleted === 0) {
		logger.debug('No excess occurrences to prune', contextId);
		return 0;
	}

	logger.info('Pruned excess occurrences', contextId, { deleted });

	return deleted;
};
