import { getComposioUserId } from './get-composio-user-id';
import { getComposioClient } from './init-composio-client';

export const createInvestigationSession = async (input: {
	organizationId: string;
	connectedAccounts: { toolkitSlug: string; connectedAccountId: string }[];
}): Promise<{ sessionId: string; mcpUrl: string }> => {
	const connectedAccounts: Record<string, string[]> = {};
	for (const account of input.connectedAccounts) {
		const ids = connectedAccounts[account.toolkitSlug];
		if (ids) ids.push(account.connectedAccountId);
		else connectedAccounts[account.toolkitSlug] = [account.connectedAccountId];
	}

	// Keep the default tool router. Preloading tools sends every tool schema to the model
	// on each request, and OpenAI rejects the whole request over one bad regex pattern.
	const session = await getComposioClient().sessions.create(
		getComposioUserId(input.organizationId),
		{
			mcp: true,
			toolkits: { enable: Object.keys(connectedAccounts) },
			manageConnections: false,
			sandbox: { enable: false },
			proxyExecute: false,
			multiAccount: { enable: true },
			connectedAccounts,
		},
	);

	if (!session.mcp.url) throw new Error('Composio session did not return an MCP URL');

	return { sessionId: session.sessionId, mcpUrl: session.mcp.url };
};
