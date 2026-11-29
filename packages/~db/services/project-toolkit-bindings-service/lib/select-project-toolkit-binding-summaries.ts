import { TABLES } from '~core/constants';
import { db } from '../../..';

export const selectProjectToolkitBindingSummaries = () =>
	db
		.selectFrom(TABLES.ProjectToolkitBinding)
		.innerJoin(
			TABLES.OrganizationToolkitConnection,
			'organization_toolkit_connection.id',
			'project_toolkit_binding.organization_toolkit_connection_id',
		)
		.select([
			'project_toolkit_binding.id',
			'project_toolkit_binding.organization_toolkit_connection_id',
			'organization_toolkit_connection.toolkit_slug',
			'organization_toolkit_connection.display_name',
		]);
