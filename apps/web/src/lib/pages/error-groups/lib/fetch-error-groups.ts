import { api } from '~api';
import type { ErrorGroupListItemSchema } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';

export const fetchErrorGroups = async (
	projectId: string,
	input: {
		environment: Environment;
		cursor?: string;
	},
): Promise<{ items: ErrorGroupListItemSchema[]; next_cursor: string | null }> => {
	const { data, error } = await api.errorGroups.get({
		query: {
			environment: input.environment,
			project_ids: projectId,
			...(input.cursor ? { cursor: input.cursor } : {}),
		},
	});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to fetch errors');
	}

	return data.payload;
};
