import { TABLES } from '~core/constants';
import { db } from '../../..';

export const existsOrganizationMember = async (input: {
	userId: string;
	organizationId: string;
}) => {
	const row = await db
		.selectFrom(TABLES.Member)
		.select('userId')
		.where('userId', '=', input.userId)
		.where('organizationId', '=', input.organizationId)
		.executeTakeFirst();

	return row !== undefined;
};
