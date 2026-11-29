import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const isOrganizationMember = async (
	organizationId: string,
	userId: string,
	contextId: string,
): Promise<boolean> => {
	logger.info('Checking if user is a member of the organization', contextId, {
		organizationId,
		userId,
	});

	const member = await db
		.selectFrom(TABLES.Member)
		.select('id')
		.where('organizationId', '=', organizationId)
		.where('userId', '=', userId)
		.executeTakeFirst();

	logger.info('Member found', contextId, { member });

	return member !== undefined;
};
