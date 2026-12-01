import { api } from '~api';
import type { ExecutionTypeListPayload, FunctionListSort } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export const fetchExecutionTypes = async (
	projectId: string,
	input: {
		environment: Environment;
		sort: FunctionListSort;
		cursor?: string;
		q?: string;
	},
): Promise<ExecutionTypeListPayload> => {
	const { data, error } = await api.executionTypes({ projectId }).get({
		query: {
			environment: input.environment,
			sort: input.sort,
			...(input.cursor ? { cursor: input.cursor } : {}),
			...(input.q ? { q: input.q } : {}),
		},
	});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to fetch execution types');
	}

	return data.payload;
};
