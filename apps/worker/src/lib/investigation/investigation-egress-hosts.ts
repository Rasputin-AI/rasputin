import { getCompletionOrigin } from './get-completion-origin';

export const COMPOSIO_SESSION_SECRET_DOMAINS = ['backend.composio.dev'] as const;

export const investigationEgressHosts = (mcpUrl?: string | null): string[] => [
	...new Set([
		'github.com',
		'ai-gateway.vercel.sh',
		'models.dev',
		...COMPOSIO_SESSION_SECRET_DOMAINS,
		new URL(getCompletionOrigin()).hostname,
		...(mcpUrl ? [new URL(mcpUrl).hostname] : []),
	]),
];
