import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteGithubByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<void> => {
	logger.info('Deleting GitHub project integration', contextId, { projectId });

	await db
		.deleteFrom(TABLES.ProjectIntegration)
		.where('project_id', '=', projectId)
		.where('kind', '=', 'github')
		.execute();
};
