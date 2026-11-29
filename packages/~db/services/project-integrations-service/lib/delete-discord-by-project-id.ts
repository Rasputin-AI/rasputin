import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteDiscordByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<void> => {
	logger.info('Deleting Discord project integration', contextId, { projectId });

	await db
		.deleteFrom(TABLES.ProjectIntegration)
		.where('project_id', '=', projectId)
		.where('kind', '=', 'discord')
		.execute();
};
