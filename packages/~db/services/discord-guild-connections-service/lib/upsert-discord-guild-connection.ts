import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { DiscordGuildConnectionsRow } from './discord-guild-connection-service-types';

export const upsertDiscordGuildConnection = async (input: {
	organizationId: string;
	guildId: string;
	contextId: string;
}): Promise<DiscordGuildConnectionsRow | undefined> => {
	logger.info('Upserting Discord guild connection', input.contextId, {
		organizationId: input.organizationId,
		guildId: input.guildId,
	});

	const connection = await db
		.insertInto(TABLES.DiscordGuildConnection)
		.values({
			organization_id: input.organizationId,
			guild_id: input.guildId,
		})
		.onConflict((oc) =>
			oc.columns(['organization_id', 'guild_id']).doUpdateSet({
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirst();

	logger.info('Discord guild connection upserted', input.contextId, {
		discordGuildConnectionId: connection?.id,
	});

	return connection;
};
