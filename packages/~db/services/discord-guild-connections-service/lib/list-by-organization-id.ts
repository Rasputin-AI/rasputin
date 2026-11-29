import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { DiscordGuildConnectionsRow } from './discord-guild-connection-service-types';

export const listByOrganizationId = async (
	organizationId: string,
	contextId: string,
): Promise<DiscordGuildConnectionsRow[]> => {
	logger.info('Listing Discord guild connections by organization ID', contextId, {
		organizationId,
	});

	const connections = await db
		.selectFrom(TABLES.DiscordGuildConnection)
		.selectAll()
		.where('organization_id', '=', organizationId)
		.orderBy('created_at', 'asc')
		.execute();

	logger.info('Discord guild connections found', contextId, { count: connections.length });

	return connections;
};
