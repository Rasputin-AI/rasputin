import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { GithubIntegrationConfig } from '../../../schemas';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const upsertGithubProjectIntegration = async (input: {
	projectId: string;
	githubInstallationId: string;
	config: GithubIntegrationConfig;
	contextId: string;
}): Promise<ProjectIntegrationsRow> => {
	logger.info('Upserting GitHub project integration', input.contextId, { input });

	const row = await db
		.insertInto(TABLES.ProjectIntegration)
		.values({
			project_id: input.projectId,
			kind: 'github',
			github_installation_id: input.githubInstallationId,
			config: input.config,
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'kind']).doUpdateSet({
				github_installation_id: input.githubInstallationId,
				config: input.config,
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirstOrThrow();

	return row;
};
