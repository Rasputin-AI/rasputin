import { api } from '~api';

export const fetchFunctionSourceLocation = async (
	projectId: string,
	logicalKey: string,
	release: string,
): Promise<string | null> => {
	const { data, error } = await api
		.functions({ projectId })({ logicalKey })
		.source.get({ query: { release } });

	if (error) return null;

	return data.payload.path;
};
