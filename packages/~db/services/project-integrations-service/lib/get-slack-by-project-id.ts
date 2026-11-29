import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const getSlackByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<ProjectIntegrationsRow | null> => {
	logger.info('Getting Slack project integration', contextId, { projectId });

	const row = await db
		.selectFrom(TABLES.ProjectIntegration)
		.selectAll()
		.where('project_id', '=', projectId)
		.where('kind', '=', 'slack')
		.executeTakeFirst();

	return row ?? null;
};
