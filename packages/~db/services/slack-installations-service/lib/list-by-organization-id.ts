import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { SlackInstallationPublicRow } from './slack-installation-service-types';

export const listByOrganizationId = async (
	organizationId: string,
	contextId: string,
): Promise<SlackInstallationPublicRow[]> => {
	logger.info('Listing Slack installations by organization ID', contextId, { organizationId });

	const installations = await db
		.selectFrom(TABLES.SlackInstallation)
		.select([
			'id',
			'organization_id',
			'team_id',
			'team_name',
			'bot_user_id',
			'created_at',
			'updated_at',
		])
		.where('organization_id', '=', organizationId)
		.orderBy('created_at', 'asc')
		.execute();

	logger.info('Slack installations found', contextId, { count: installations.length });

	return installations;
};
