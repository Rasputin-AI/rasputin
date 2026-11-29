import { api } from '~api';
import { isBillingBlockCode } from '~core/lib/is-billing-block-code';
import type { CreateProjectResponse } from '.';

export const createProject = async (name: string): Promise<CreateProjectResponse> => {
	const { data, error } = await api.projects.post({ name });

	if (error) {
		const rawCode = 'code' in error.value ? error.value.code : undefined;

		return {
			project: null,
			api_key: null,
			dsn: null,
			errorMessage: error.value.message ?? 'Failed to create project',
			billingCode: isBillingBlockCode(rawCode) ? rawCode : undefined,
			success: false,
		};
	}

	return {
		project: data.payload.project,
		api_key: data.payload.api_key,
		dsn: data.payload.dsn,
		success: true,
	};
};
