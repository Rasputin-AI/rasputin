import { api } from '~api';

export const createUsageTopup = async (
	creditUsd: number,
): Promise<{ url?: string; errorMessage?: string }> => {
	const { data, error } = await api.organizations.usage.topup.post({ creditUsd });

	if (error) {
		return { errorMessage: error.value.message ?? 'Failed to start checkout' };
	}

	return { url: data.payload.url };
};
