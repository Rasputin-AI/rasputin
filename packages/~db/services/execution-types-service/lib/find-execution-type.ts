import { TABLES } from '~core/constants';
import { db } from '../../..';

export const findExecutionType = async (input: {
	projectId: string;
	organizationId: string;
	executionTypeId: string;
}) =>
	db
		.selectFrom(TABLES.ExecutionType)
		.selectAll()
		.where('id', '=', input.executionTypeId)
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.executeTakeFirst();
