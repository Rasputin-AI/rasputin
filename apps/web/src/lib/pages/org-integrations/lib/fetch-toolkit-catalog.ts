import { api } from '~api';
import type { ToolkitCatalogItem } from '~core/data-types';

export const fetchToolkitCatalog = async (
	search?: string,
	cursor?: string,
): Promise<{ items: ToolkitCatalogItem[]; next_cursor: string | null }> => {
	const { data, error } = await api.toolkits.catalog.get({
		query: {
			...(search ? { search } : {}),
			...(cursor ? { cursor } : {}),
		},
	});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to load investigation tools');
	}

	return data.payload;
};
