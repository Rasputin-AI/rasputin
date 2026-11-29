import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteByTeamId = async (teamId: string, contextId: string): Promise<number> => {
	logger.info('Deleting Slack installations by team ID', contextId, { teamId });

	const result = await db
		.deleteFrom(TABLES.SlackInstallation)
		.where('team_id', '=', teamId)
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows);

	logger.info('Slack installations deleted by team ID', contextId, { teamId, deleted });

	return deleted;
};
