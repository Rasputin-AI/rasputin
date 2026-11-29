import { TABLES } from '~core/constants';
import { db } from '../../..';

export const persistLastActiveOrganizationId = async (
	userId: string,
	organizationId: string,
): Promise<void> => {
	await db
		.updateTable(TABLES.User)
		.set({ lastActiveOrganizationId: organizationId })
		.where('id', '=', userId)
		.where((eb) =>
			eb.or([
				eb('lastActiveOrganizationId', 'is', null),
				eb('lastActiveOrganizationId', '!=', organizationId),
			]),
		)
		.execute();
};
