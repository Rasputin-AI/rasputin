import { deleteById } from './lib/delete-by-id';
import { getById } from './lib/get-by-id';
import { listByOrganizationId } from './lib/list-by-organization-id';
import { upsertDiscordGuildConnection } from './lib/upsert-discord-guild-connection';

export class DiscordGuildConnections {
	static listByOrganizationId = listByOrganizationId;
	static getById = getById;
	static upsert = upsertDiscordGuildConnection;
	static deleteById = deleteById;
}
