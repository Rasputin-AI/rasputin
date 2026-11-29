import { deleteByInstallationId } from './lib/delete-by-installation-id';
import { getById } from './lib/get-by-id';
import { listByOrganizationId } from './lib/list-by-organization-id';
import { upsertGithubInstallation } from './lib/upsert-github-installation';

export class GithubInstallations {
	static listByOrganizationId = listByOrganizationId;
	static getById = getById;
	static upsert = upsertGithubInstallation;
	static deleteByInstallationId = deleteByInstallationId;
}
