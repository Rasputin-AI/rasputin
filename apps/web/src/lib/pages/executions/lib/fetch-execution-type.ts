import { api } from '~api';
import type { ExecutionTypeDetail } from '~core/data-types';

export const fetchExecutionType = async (
	projectId: string,
	executionTypeId: string,
): Promise<ExecutionTypeDetail> => {
	const { data, error } = await api.executionTypes({ projectId })({ executionTypeId }).get();

	if (error) {
		throw new Error(error.value.message ?? 'Failed to fetch execution type');
	}

	return data.payload;
};
