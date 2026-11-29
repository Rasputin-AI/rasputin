import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { OrganizationToolkitConnectionRow } from './organization-toolkit-connections-service-types';

export const listByOrganizationId = async (
	organizationId: string,
	contextId: string,
): Promise<OrganizationToolkitConnectionRow[]> => {
	logger.info('Listing toolkit connections by organization ID', contextId, { organizationId });

	const connections = await db
		.selectFrom(TABLES.OrganizationToolkitConnection)
		.selectAll()
		.where('organization_id', '=', organizationId)
		.orderBy('display_name', 'asc')
		.execute();

	logger.info('Toolkit connections found', contextId, { count: connections.length });

	return connections;
};
