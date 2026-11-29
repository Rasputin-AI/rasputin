import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { DiscordGuildConnectionsRow } from './discord-guild-connection-service-types';

export const getById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<DiscordGuildConnectionsRow | undefined> => {
	logger.info('Getting Discord guild connection by ID', contextId, { id, organizationId });

	const connection = await db
		.selectFrom(TABLES.DiscordGuildConnection)
		.selectAll()
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	logger.info('Discord guild connection lookup complete', contextId, {
		found: Boolean(connection),
	});

	return connection;
};
