import { logger } from '~core/logger';
import { notifyErrorAlert } from '../../notifications/notify-investigation';
import { findUnalertedValidGroup } from './find-unalerted-groups';

export const alertValidGroup = async (errorGroupId: string, contextId: string): Promise<void> => {
	const group = await findUnalertedValidGroup(errorGroupId, contextId);
	if (!group) return;

	try {
		const sent = await notifyErrorAlert(
			{
				organizationId: group.organization_id,
				projectId: group.project_id,
				errorGroupId: group.id,
				triggerReason: 'new_fingerprint',
			},
			contextId,
		);

		if (sent) {
			logger.info('Error alert sent', contextId, { errorGroupId: group.id });
		}
	} catch (error) {
		logger.error('Failed to alert valid group', contextId, {
			errorGroupId: group.id,
			error,
		});
		throw error;
	}
};
