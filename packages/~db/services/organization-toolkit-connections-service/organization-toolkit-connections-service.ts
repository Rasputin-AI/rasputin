import { deleteById } from './lib/delete-by-id';
import { getOrganizationToolkitConnectionsById } from './lib/get-organization-toolkit-connections-by-id';
import { listByOrganizationId } from './lib/list-by-organization-id';
import { upsert } from './lib/upsert';

export class OrganizationToolkitConnections {
	static listByOrganizationId = listByOrganizationId;
	static getById = getOrganizationToolkitConnectionsById;
	static upsert = upsert;
	static deleteById = deleteById;
}
