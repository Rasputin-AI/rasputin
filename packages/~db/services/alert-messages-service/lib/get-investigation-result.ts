import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { AlertMessageProvider } from '../../../schemas/alert-message-schema';
import type { AlertMessageRecord } from './alert-message-record';

export const getInvestigationResult = async (
	investigationId: string,
	provider: AlertMessageProvider,
	contextId: string,
): Promise<AlertMessageRecord | null> => {
	logger.info('Getting investigation result alert message', contextId, {
		investigationId,
		provider,
	});

	const row = await db
		.selectFrom(TABLES.AlertMessage)
		.select(['channel_id', 'message_id', 'parent_message_id', 'body'])
		.where('investigation_id', '=', investigationId)
		.where('provider', '=', provider)
		.where('kind', '=', 'investigation_result')
		.executeTakeFirst();

	return row ?? null;
};
