import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { PRUNE_CODE_SNIPPETS_BATCH_LIMIT } from './retention-config';

export const pruneExpiredCodeSnippets = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	logger.debug('Pruning expired code snippets', contextId);

	const expired = await db
		.selectFrom(TABLES.CodeSnippet)
		.select('id')
		.where('expires_at', '<', now)
		.limit(PRUNE_CODE_SNIPPETS_BATCH_LIMIT)
		.execute();

	if (expired.length === 0) {
		logger.debug('No expired code snippets to prune', contextId);
		return 0;
	}

	const result = await db
		.deleteFrom(TABLES.CodeSnippet)
		.where(
			'id',
			'in',
			expired.map((row) => row.id),
		)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows ?? expired.length);

	logger.info('Pruned expired code snippets', contextId, { deleted });

	return deleted;
};
