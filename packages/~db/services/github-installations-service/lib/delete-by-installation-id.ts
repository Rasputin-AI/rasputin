import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const deleteByInstallationId = async (
	installationId: number,
	contextId: string,
): Promise<boolean> => {
	logger.info('Deleting Github installation by GitHub installation ID', contextId, {
		installationId,
	});

	const result = await db
		.deleteFrom(TABLES.GithubInstallation)
		.where('installation_id', '=', String(installationId))
		.executeTakeFirst();

	const deleted = Number(result.numDeletedRows) > 0;

	logger.info('Github installation delete complete', contextId, { installationId, deleted });

	return deleted;
};
