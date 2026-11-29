import { api } from '~api';
import type { ErrorGroupDetailSchema } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export type FetchErrorGroupResponse = {
	errorGroup: ErrorGroupDetailSchema | null;
	errorMessage?: string;
	success: boolean;
};

export const fetchErrorGroup = async (
	errorGroupId: string,
	environment: Environment,
): Promise<FetchErrorGroupResponse> => {
	const { data, error } = await api.errorGroups({ errorGroupId }).get({
		query: { environment },
	});

	if (error) {
		return {
			errorGroup: null,
			errorMessage: error.value.message ?? 'Failed to fetch error',
			success: false,
		};
	}

	return {
		errorGroup: data.payload,
		success: true,
	};
};
