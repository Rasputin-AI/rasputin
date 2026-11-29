import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { OrganizationToolkitConnectionRow } from './organization-toolkit-connections-service-types';

export const upsert = async (input: {
	organizationId: string;
	toolkitSlug: string;
	composioConnectedAccountId: string;
	displayName: string;
	connectedByUserId: string | null;
	contextId: string;
}): Promise<OrganizationToolkitConnectionRow | undefined> => {
	logger.info('Upserting toolkit connection', input.contextId, {
		organizationId: input.organizationId,
		toolkitSlug: input.toolkitSlug,
	});

	const connection = await db
		.insertInto(TABLES.OrganizationToolkitConnection)
		.values({
			organization_id: input.organizationId,
			toolkit_slug: input.toolkitSlug,
			composio_connected_account_id: input.composioConnectedAccountId,
			display_name: input.displayName,
			connected_by_user_id: input.connectedByUserId,
		})
		.onConflict((oc) =>
			oc.column('composio_connected_account_id').doUpdateSet({
				display_name: input.displayName,
				connected_by_user_id: input.connectedByUserId,
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirst();

	logger.info('Toolkit connection upserted', input.contextId, {
		toolkitConnectionId: connection?.id,
	});

	return connection;
};
