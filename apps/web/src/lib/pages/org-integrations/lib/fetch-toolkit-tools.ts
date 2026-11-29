import { api } from '~api';
import type { ToolkitCapabilities } from '~core/data-types';

export const fetchToolkitTools = async (toolkitSlug: string): Promise<ToolkitCapabilities> => {
	const { data, error } = await api.toolkits.tools.get({
		query: { toolkit: toolkitSlug },
	});

	if (error) {
		throw new Error(error.value.message ?? 'Failed to load integration tools');
	}

	return data.payload;
};
