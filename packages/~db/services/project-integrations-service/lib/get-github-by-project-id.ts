import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const getGithubByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<ProjectIntegrationsRow | null> => {
	logger.info('Getting GitHub project integration', contextId, { projectId });

	const row = await db
		.selectFrom(TABLES.ProjectIntegration)
		.selectAll()
		.where('project_id', '=', projectId)
		.where('kind', '=', 'github')
		.executeTakeFirst();

	return row ?? null;
};
