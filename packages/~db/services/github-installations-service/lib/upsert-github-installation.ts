import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { GithubInstallationsRow } from './github-installation-service-types';

export const upsertGithubInstallation = async (input: {
	organizationId: string;
	installationId: number;
	contextId: string;
}): Promise<GithubInstallationsRow | undefined> => {
	logger.info('Upserting Github installation', input.contextId, { input });

	const installation = await db
		.insertInto(TABLES.GithubInstallation)
		.values({
			organization_id: input.organizationId,
			installation_id: input.installationId,
		})
		.onConflict((oc) =>
			oc.columns(['organization_id', 'installation_id']).doUpdateSet({
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirst();

	logger.info('Github installation upserted', input.contextId, { installation });

	return installation;
};
