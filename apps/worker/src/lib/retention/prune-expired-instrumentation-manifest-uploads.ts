import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { PRUNE_INSTRUMENTATION_MANIFEST_UPLOADS_BATCH_LIMIT } from './retention-config';

export const pruneExpiredInstrumentationManifestUploads = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	logger.debug('Pruning expired instrumentation manifest uploads', contextId);

	const expired = await db
		.selectFrom(TABLES.InstrumentationManifestUpload)
		.select('id')
		.where('status', '=', 'pending')
		.where('reserved_until', '<', now)
		.limit(PRUNE_INSTRUMENTATION_MANIFEST_UPLOADS_BATCH_LIMIT)
		.execute();

	if (expired.length === 0) {
		logger.debug('No expired instrumentation manifest uploads to prune', contextId);
		return 0;
	}

	const result = await db
		.deleteFrom(TABLES.InstrumentationManifestUpload)
		.where(
			'id',
			'in',
			expired.map((row) => row.id),
		)
		.where('status', '=', 'pending')
		.where('reserved_until', '<', now)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows ?? 0);
	if (deleted === 0) return 0;

	logger.info('Pruned expired instrumentation manifest uploads', contextId, { deleted });

	return deleted;
};
