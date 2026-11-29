import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { SlackInstallationsRow } from './slack-installation-service-types';

export const upsertSlackInstallation = async (input: {
	organizationId: string;
	teamId: string;
	teamName: string;
	botUserId: string;
	encryptedBotToken: string;
	contextId: string;
}): Promise<SlackInstallationsRow | undefined> => {
	logger.info('Upserting Slack installation', input.contextId, {
		organizationId: input.organizationId,
		teamId: input.teamId,
	});

	const installation = await db
		.insertInto(TABLES.SlackInstallation)
		.values({
			organization_id: input.organizationId,
			team_id: input.teamId,
			team_name: input.teamName,
			bot_user_id: input.botUserId,
			encrypted_bot_token: input.encryptedBotToken,
		})
		.onConflict((oc) =>
			oc.columns(['organization_id', 'team_id']).doUpdateSet({
				team_name: input.teamName,
				bot_user_id: input.botUserId,
				encrypted_bot_token: input.encryptedBotToken,
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirst();

	logger.info('Slack installation upserted', input.contextId, {
		slackInstallationId: installation?.id,
	});

	return installation;
};
