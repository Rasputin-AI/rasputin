import { api } from '~api';
import type { CodeSnippetResult } from '~core/data-types';

export const fetchFunctionSnippet = async (
	projectId: string,
	logicalKey: string,
	release: string,
): Promise<CodeSnippetResult> => {
	const { data, error } = await api
		.functions({ projectId })({ logicalKey })
		.snippet.get({ query: { release } });

	if (error) throw new Error(error.value.message ?? 'Failed to load source');

	return data.payload;
};
