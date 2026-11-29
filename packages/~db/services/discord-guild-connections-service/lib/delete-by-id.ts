import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<boolean> => {
	logger.info('Deleting Discord guild connection', contextId, { id, organizationId });

	const result = await db
		.deleteFrom(TABLES.DiscordGuildConnection)
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows) > 0;

	logger.info('Discord guild connection delete complete', contextId, { id, deleted });

	return deleted;
};
