import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { PRUNE_SOURCE_FILES_BATCH_LIMIT } from './retention-config';

export const pruneExpiredSourceFiles = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	logger.debug('Pruning expired source files', contextId);

	const expired = await db
		.selectFrom(TABLES.SourceFile)
		.select('id')
		.where('expires_at', '<', now)
		.limit(PRUNE_SOURCE_FILES_BATCH_LIMIT)
		.execute();

	if (expired.length === 0) {
		logger.debug('No expired source files to prune', contextId);
		return 0;
	}

	const result = await db
		.deleteFrom(TABLES.SourceFile)
		.where(
			'id',
			'in',
			expired.map((row) => row.id),
		)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows ?? expired.length);

	logger.info('Pruned expired source files', contextId, { deleted });

	return deleted;
};
