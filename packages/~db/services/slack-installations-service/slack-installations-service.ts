import { deleteById } from './lib/delete-by-id';
import { deleteByTeamId } from './lib/delete-by-team-id';
import { getById } from './lib/get-by-id';
import { listByOrganizationId } from './lib/list-by-organization-id';
import { upsertSlackInstallation } from './lib/upsert-slack-installation';

export class SlackInstallations {
	static listByOrganizationId = listByOrganizationId;
	static getById = getById;
	static upsert = upsertSlackInstallation;
	static deleteById = deleteById;
	static deleteByTeamId = deleteByTeamId;
}
