import { api } from '~api';
import type {
	FunctionListActivity,
	FunctionListPayload,
	FunctionListRange,
	FunctionListSort,
} from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

type FetchFunctionsInput = {
	environment: Environment;
	range: FunctionListRange;
	sort: FunctionListSort;
	q?: string;
	named?: boolean;
	cursor?: string;
	activity: FunctionListActivity;
	from?: string;
	to?: string;
	executionTypeId?: string;
};

export const fetchFunctions = async (
	projectId: string,
	input: FetchFunctionsInput,
): Promise<FunctionListPayload> => {
	const { data, error } = await api.functions({ projectId }).get({ query: input });

	if (error) throw new Error(error.value.message ?? 'Failed to fetch functions');

	return data.payload;
};
