import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { notifyDeployDetected } from '~integrations/server';

export const alertDeployDetected = async (deployId: string, contextId: string): Promise<void> => {
	const deploy = await db
		.selectFrom(TABLES.Deploy)
		.select(['organization_id', 'project_id', 'release', 'environment'])
		.where('id', '=', deployId)
		.where('notified_at', 'is', null)
		.executeTakeFirst();
	if (!deploy) return;

	if (deploy.environment === 'production') {
		await notifyDeployDetected({
			organizationId: deploy.organization_id,
			projectId: deploy.project_id,
			release: deploy.release,
			contextId,
		});
		logger.info('Deploy detected alert sent', contextId, { deployId, release: deploy.release });
	}

	await db
		.updateTable(TABLES.Deploy)
		.set({ notified_at: new Date() })
		.where('id', '=', deployId)
		.where('notified_at', 'is', null)
		.execute();
};
