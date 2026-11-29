import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { expiredSupersededIds } from './expired-superseded-ids';
import { PRUNE_INSTRUMENTATION_MANIFESTS_BATCH_LIMIT } from './retention-config';

export const pruneSupersededInstrumentationManifests = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	logger.debug('Pruning superseded instrumentation manifests', contextId);

	const expired = await expiredSupersededIds(now, PRUNE_INSTRUMENTATION_MANIFESTS_BATCH_LIMIT);

	if (expired.length === 0) {
		logger.debug('No superseded instrumentation manifests to prune', contextId);
		return 0;
	}

	const result = await db
		.deleteFrom(TABLES.InstrumentationManifest)
		.where('id', 'in', expired)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows ?? expired.length);

	logger.info('Pruned superseded instrumentation manifests', contextId, { deleted });

	return deleted;
};
