import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { notifyErrorAlert } from '../../notifications/notify-investigation';

export const alertRegressionGroup = async (
	errorGroupId: string,
	contextId: string,
): Promise<void> => {
	const row = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'regressed_at',
			'regressed_in_deploy_id',
			'error_alerted_at',
		])
		.where('id', '=', errorGroupId)
		.where('classification', '=', 'valid')
		.executeTakeFirst();

	if (!row?.regressed_at || !row.regressed_in_deploy_id) return;
	if (row.error_alerted_at && row.error_alerted_at >= row.regressed_at) return;

	try {
		const sent = await notifyErrorAlert(
			{
				organizationId: row.organization_id,
				projectId: row.project_id,
				errorGroupId: row.id,
				triggerReason: 'regression',
			},
			contextId,
		);

		if (sent) {
			logger.info('Regression error alert sent', undefined, {
				errorGroupId: row.id,
				projectId: row.project_id,
			});
		}
	} catch (error) {
		logger.error('Failed to alert regression group', contextId, {
			errorGroupId: row.id,
			error,
		});
		throw error;
	}
};
