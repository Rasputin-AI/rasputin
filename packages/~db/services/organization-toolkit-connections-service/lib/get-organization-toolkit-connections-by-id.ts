import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { OrganizationToolkitConnectionRow } from './organization-toolkit-connections-service-types';

export const getOrganizationToolkitConnectionsById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<OrganizationToolkitConnectionRow | undefined> => {
	logger.info('Getting toolkit connection by ID', contextId, { id, organizationId });

	const connection = await db
		.selectFrom(TABLES.OrganizationToolkitConnection)
		.selectAll()
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	logger.info('Toolkit connection lookup complete', contextId, { found: Boolean(connection) });

	return connection;
};
