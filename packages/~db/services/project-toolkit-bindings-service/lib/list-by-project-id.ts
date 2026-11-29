import type { ProjectToolkitBindingSummary } from '~core/data-types';
import { logger } from '~core/logger';
import { selectProjectToolkitBindingSummaries } from './select-project-toolkit-binding-summaries';

export const listByProjectId = async (
	projectId: string,
	contextId: string,
): Promise<ProjectToolkitBindingSummary[]> => {
	logger.info('Listing toolkit bindings by project ID', contextId, { projectId });

	const bindings = await selectProjectToolkitBindingSummaries()
		.where('project_toolkit_binding.project_id', '=', projectId)
		.orderBy('organization_toolkit_connection.display_name', 'asc')
		.execute();

	logger.info('Toolkit bindings found', contextId, { count: bindings.length });

	return bindings;
};
