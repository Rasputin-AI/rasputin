import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const getDiscordByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<ProjectIntegrationsRow | null> => {
	logger.info('Getting Discord project integration', contextId, { projectId });

	const row = await db
		.selectFrom(TABLES.ProjectIntegration)
		.selectAll()
		.where('project_id', '=', projectId)
		.where('kind', '=', 'discord')
		.executeTakeFirst();

	return row ?? null;
};
