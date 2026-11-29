import { getComposioClient } from './init-composio-client';

export const deleteConnectedAccount = async (connectedAccountId: string): Promise<void> => {
	await getComposioClient().connectedAccounts.delete(connectedAccountId);
};
