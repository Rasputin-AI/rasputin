import env from '~env';
import { Composio } from '~integrations/server';
import type { InvestigationContext } from './load-investigation-context';

export const ensureInvestigationComposioMcp = async (input: {
	organizationId: string;
	toolkits: InvestigationContext['toolkits'];
	storedMcpUrl: string | null;
	persist: (session: { composio_session_id: string; composio_mcp_url: string }) => Promise<void>;
}): Promise<string | null> => {
	if (!env.features.composio) return null;
	if (input.storedMcpUrl) return input.storedMcpUrl;
	if (!input.toolkits.length) return null;

	const session = await Composio.createInvestigationSession({
		organizationId: input.organizationId,
		connectedAccounts: input.toolkits.map((toolkit) => ({
			toolkitSlug: toolkit.slug,
			connectedAccountId: toolkit.composioConnectedAccountId,
		})),
	});

	await input.persist({
		composio_session_id: session.sessionId,
		composio_mcp_url: session.mcpUrl,
	});

	return session.mcpUrl;
};
