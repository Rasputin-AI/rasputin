import { TABLES } from '~core/constants';
import { db } from '../../..';

export const resolveActiveOrganizationId = async (input: {
	userId: string;
	lastActiveOrganizationId: string | null;
}): Promise<string | null> => {
	const memberships = await db
		.selectFrom(TABLES.Member)
		.select('organizationId')
		.where('userId', '=', input.userId)
		.orderBy('createdAt', 'asc')
		.execute();

	if (memberships.length === 0) {
		return null;
	}

	if (
		input.lastActiveOrganizationId &&
		memberships.some((member) => member.organizationId === input.lastActiveOrganizationId)
	) {
		return input.lastActiveOrganizationId;
	}

	const earliestMembership = memberships[0];
	return earliestMembership?.organizationId ?? null;
};
