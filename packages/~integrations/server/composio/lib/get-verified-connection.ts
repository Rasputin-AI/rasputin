import { getComposioUserId } from './get-composio-user-id';
import { getComposioClient } from './init-composio-client';

export const getVerifiedConnection = async (input: {
	connectedAccountId: string;
	organizationId: string;
	toolkitSlug: string;
}): Promise<void> => {
	const { items } = await getComposioClient().connectedAccounts.list({
		userIds: [getComposioUserId(input.organizationId)],
		toolkitSlugs: [input.toolkitSlug],
	});

	const account = items.find((item) => item.id === input.connectedAccountId);

	if (!account) {
		throw new Error('Connected account does not belong to this organization');
	}
};
