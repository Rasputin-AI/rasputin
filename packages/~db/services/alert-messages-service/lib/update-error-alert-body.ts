import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { AlertMessageProvider } from '../../../schemas/alert-message-schema';

export const updateErrorAlertBody = async (input: {
	errorGroupId: string;
	provider: AlertMessageProvider;
	body: string;
	contextId: string;
}): Promise<void> => {
	logger.info('Updating error alert message body', input.contextId, {
		errorGroupId: input.errorGroupId,
		provider: input.provider,
	});

	await db
		.updateTable(TABLES.AlertMessage)
		.set({ body: input.body, updated_at: new Date() })
		.where('error_group_id', '=', input.errorGroupId)
		.where('provider', '=', input.provider)
		.where('kind', '=', 'error_alert')
		.execute();
};
