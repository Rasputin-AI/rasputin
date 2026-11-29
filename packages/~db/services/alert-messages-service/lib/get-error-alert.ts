import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { AlertMessageProvider } from '../../../schemas/alert-message-schema';
import type { AlertMessageRecord } from './alert-message-record';

export const getErrorAlert = async (
	errorGroupId: string,
	provider: AlertMessageProvider,
	contextId: string,
): Promise<AlertMessageRecord | null> => {
	logger.info('Getting error alert message', contextId, { errorGroupId, provider });

	const row = await db
		.selectFrom(TABLES.AlertMessage)
		.select(['channel_id', 'message_id', 'parent_message_id', 'body'])
		.where('error_group_id', '=', errorGroupId)
		.where('provider', '=', provider)
		.where('kind', '=', 'error_alert')
		.executeTakeFirst();

	return row ?? null;
};
