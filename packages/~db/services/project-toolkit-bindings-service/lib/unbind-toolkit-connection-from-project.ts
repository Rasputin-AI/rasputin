import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const unbindToolkitConnectionFromProject = async (
	projectId: string,
	connectionId: string,
	contextId: string,
): Promise<boolean> => {
	logger.info('Unbinding toolkit connection from project', contextId, {
		projectId,
		connectionId,
	});

	const result = await db
		.deleteFrom(TABLES.ProjectToolkitBinding)
		.where('project_id', '=', projectId)
		.where('organization_toolkit_connection_id', '=', connectionId)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows) > 0;

	logger.info('Toolkit binding delete complete', contextId, { deleted });

	return deleted;
};
