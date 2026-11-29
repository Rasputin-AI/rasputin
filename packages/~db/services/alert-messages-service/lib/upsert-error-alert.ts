import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { AlertMessageProvider } from '../../../schemas/alert-message-schema';

export const upsertErrorAlert = async (input: {
	organizationId: string;
	projectId: string;
	provider: AlertMessageProvider;
	errorGroupId: string;
	channelId: string;
	messageId: string;
	body: string;
	contextId: string;
}): Promise<void> => {
	logger.info('Upserting error alert message', input.contextId, {
		errorGroupId: input.errorGroupId,
		provider: input.provider,
		channelId: input.channelId,
	});

	await db
		.insertInto(TABLES.AlertMessage)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			provider: input.provider,
			kind: 'error_alert',
			error_group_id: input.errorGroupId,
			channel_id: input.channelId,
			message_id: input.messageId,
			body: input.body,
		})
		.onConflict((conflict) =>
			conflict
				.columns(['error_group_id', 'provider'])
				.where(sql<boolean>`kind = 'error_alert'`)
				.doUpdateSet({
					channel_id: input.channelId,
					message_id: input.messageId,
					body: input.body,
					updated_at: new Date(),
				}),
		)
		.execute();
};
