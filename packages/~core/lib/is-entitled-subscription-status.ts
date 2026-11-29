import { ENTITLED_SUBSCRIPTION_STATUSES } from '../constants';

export const isEntitledSubscriptionStatus = (status: string | null | undefined): boolean => {
	if (status == null) {
		return false;
	}

	return ENTITLED_SUBSCRIPTION_STATUSES.some((entitled) => entitled === status);
};
