import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { SlackInstallationsRow } from './slack-installation-service-types';

export const getById = async (
	id: string,
	organizationId: string,
	contextId: string,
): Promise<SlackInstallationsRow | undefined> => {
	logger.info('Getting Slack installation by ID', contextId, { id, organizationId });

	const installation = await db
		.selectFrom(TABLES.SlackInstallation)
		.selectAll()
		.where('id', '=', id)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	logger.info('Slack installation lookup complete', contextId, {
		found: Boolean(installation),
	});

	return installation;
};
