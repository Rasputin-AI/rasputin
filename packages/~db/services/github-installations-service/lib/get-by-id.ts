import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { GithubInstallationsRow } from './github-installation-service-types';

export const getById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<GithubInstallationsRow | undefined> => {
	logger.info('Getting Github installation by ID', contextId, { id, organizationId });

	const installation = await db
		.selectFrom(TABLES.GithubInstallation)
		.selectAll()
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	logger.info('Github installation lookup complete', contextId, { found: Boolean(installation) });

	return installation;
};
