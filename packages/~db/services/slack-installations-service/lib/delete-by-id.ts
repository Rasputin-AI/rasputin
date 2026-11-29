import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<boolean> => {
	logger.info('Deleting Slack installation', contextId, { id, organizationId });

	const result = await db
		.deleteFrom(TABLES.SlackInstallation)
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows) > 0;

	logger.info('Slack installation delete complete', contextId, { id, deleted });

	return deleted;
};
