import { api } from '~api';
import type { FunctionDetail, FunctionListRange } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export const fetchFunctionDetail = async (
	projectId: string,
	logicalKey: string,
	query: {
		environment: Environment;
		range: FunctionListRange;
		release?: string;
		to?: string;
		from?: string;
		executionTypeId?: string;
	},
): Promise<FunctionDetail> => {
	const { data, error } = await api.functions({ projectId })({ logicalKey }).get({ query });
	if (error) throw new Error(error.value.message ?? 'Failed to fetch function');

	return data.payload;
};
