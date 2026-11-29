import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { GithubInstallationsRow } from './github-installation-service-types';

export const listByOrganizationId = async (
	organizationId: string,
	contextId: string,
): Promise<GithubInstallationsRow[]> => {
	logger.info('Listing Github installations by organization ID', contextId, { organizationId });

	const installations = await db
		.selectFrom(TABLES.GithubInstallation)
		.selectAll()
		.where('organization_id', '=', organizationId)
		.orderBy('created_at', 'asc')
		.execute();

	logger.info('Github installations found', contextId, { count: installations.length });

	return installations;
};
