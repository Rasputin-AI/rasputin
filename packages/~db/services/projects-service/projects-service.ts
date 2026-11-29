import { findAccessibleProjectForUser } from './lib/find-accessible-project-for-user';
import { listProjectsForUser } from './lib/list-projects-for-user';

export class Projects {
	static listForUser = listProjectsForUser;
	static findAccessibleForUser = findAccessibleProjectForUser;
}
