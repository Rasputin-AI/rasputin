import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { AlertMessageProvider } from '../../../schemas/alert-message-schema';

export const upsertInvestigationResult = async (input: {
	organizationId: string;
	projectId: string;
	provider: AlertMessageProvider;
	errorGroupId: string;
	investigationId: string;
	channelId: string;
	messageId: string;
	parentMessageId: string | null;
	body: string;
	contextId: string;
}): Promise<void> => {
	logger.info('Upserting investigation result alert message', input.contextId, {
		investigationId: input.investigationId,
		provider: input.provider,
		channelId: input.channelId,
	});

	await db
		.insertInto(TABLES.AlertMessage)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			provider: input.provider,
			kind: 'investigation_result',
			error_group_id: input.errorGroupId,
			investigation_id: input.investigationId,
			channel_id: input.channelId,
			message_id: input.messageId,
			parent_message_id: input.parentMessageId,
			body: input.body,
		})
		.onConflict((conflict) =>
			conflict
				.columns(['investigation_id', 'provider'])
				.where(sql<boolean>`kind = 'investigation_result'`)
				.doUpdateSet({
					channel_id: input.channelId,
					message_id: input.messageId,
					parent_message_id: input.parentMessageId,
					body: input.body,
					updated_at: new Date(),
				}),
		)
		.execute();
};
