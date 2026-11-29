import { ORGANIZATION_MONTHLY_ERROR_GROUP_LIMIT } from '~core/constants';

export const createOrganizationMonthlyErrorGroupGate = (
	currentCount: number,
	limit = ORGANIZATION_MONTHLY_ERROR_GROUP_LIMIT,
) => {
	let createdThisBatch = 0;

	return {
		allowCreate: (): boolean => {
			if (currentCount + createdThisBatch >= limit) return false;
			createdThisBatch++;
			return true;
		},
	};
};
