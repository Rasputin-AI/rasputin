import { api } from '~api';
import type { ExecutionTypeMetrics, FunctionListRange } from '~core/data-types';

export const fetchExecutionMetrics = async (
	projectId: string,
	executionTypeId: string,
	query: { range: FunctionListRange; from?: string; to?: string },
): Promise<ExecutionTypeMetrics> => {
	const { data, error } = await api
		.executionTypes({ projectId })({ executionTypeId })
		.metrics.get({ query });

	if (error) throw new Error(error.value.message ?? 'Failed to fetch execution metrics');

	return data.payload;
};
