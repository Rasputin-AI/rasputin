import { api } from '~api';

type UpdateSpendLimitResult = {
	errorMessage?: string;
	spendLimitUsd?: number | null;
};

export const updateSpendLimit = async (
	spendLimitUsd: number | null,
): Promise<UpdateSpendLimitResult> => {
	const { data, error } = await api.organizations.billingSettings.patch({ spendLimitUsd });

	if (error) {
		return { errorMessage: error.value.message ?? 'Failed to save spend limit' };
	}

	return { spendLimitUsd: data?.payload.spendLimitUsd ?? spendLimitUsd };
};
