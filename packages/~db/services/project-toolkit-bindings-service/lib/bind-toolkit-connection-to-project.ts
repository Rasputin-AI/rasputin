import { TABLES } from '~core/constants';
import type { ProjectToolkitBindingSummary } from '~core/data-types';
import { logger } from '~core/logger';
import { db } from '../../..';
import { selectProjectToolkitBindingSummaries } from './select-project-toolkit-binding-summaries';

export const bindToolkitConnectionToProject = async (input: {
	projectId: string;
	connectionId: string;
	contextId: string;
}): Promise<ProjectToolkitBindingSummary | undefined> => {
	logger.info('Binding toolkit connection to project', input.contextId, {
		projectId: input.projectId,
		connectionId: input.connectionId,
	});

	await db
		.insertInto(TABLES.ProjectToolkitBinding)
		.values({
			project_id: input.projectId,
			organization_toolkit_connection_id: input.connectionId,
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'organization_toolkit_connection_id']).doNothing(),
		)
		.execute();

	const binding = await selectProjectToolkitBindingSummaries()
		.where('project_toolkit_binding.project_id', '=', input.projectId)
		.where('project_toolkit_binding.organization_toolkit_connection_id', '=', input.connectionId)
		.executeTakeFirst();

	logger.info('Toolkit connection bound to project', input.contextId, {
		bindingId: binding?.id,
	});

	return binding;
};
