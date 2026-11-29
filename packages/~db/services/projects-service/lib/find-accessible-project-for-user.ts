import { TABLES } from '~core/constants';
import { db } from '../../../client';

type FindAccessibleProjectForUserInput = {
	userId: string;
	projectId: string;
};

export const findAccessibleProjectForUser = async (input: FindAccessibleProjectForUserInput) =>
	db
		.selectFrom(TABLES.Project)
		.select(['project.id', 'project.organization_id as organizationId'])
		.where('project.id', '=', input.projectId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'project.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();
