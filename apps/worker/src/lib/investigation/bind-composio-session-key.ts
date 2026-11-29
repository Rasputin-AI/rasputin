import env from '~env';
import { Boxd } from '~integrations/server';
import { COMPOSIO_SESSION_SECRET_DOMAINS } from './investigation-egress-hosts';

let bound: Promise<void> | undefined;

const bindComposioSessionKey = async (mcpHost?: string): Promise<void> => {
	bound ??= bind(mcpHost);
	return bound.catch((error: unknown) => {
		bound = undefined;
		throw error;
	});
};

export const readComposioSessionPlaceholder = async (
	machineId: string,
	mcpHost: string,
): Promise<string> => {
	await bindComposioSessionKey(mcpHost);
	const printed = await Boxd.execMachine(machineId, {
		command: ['printenv', 'COMPOSIO_SESSION_KEY'],
	});

	const placeholder = printed.stdout.trim();
	if (!printed.success || !placeholder.startsWith('bxds_')) {
		const detail = printed.stderr.trim() || placeholder || `exit ${printed.exitCode}`;
		throw new Error(`COMPOSIO_SESSION_KEY was not injected as a host-bound secret: ${detail}`);
	}

	return placeholder;
};

const bind = async (mcpHost?: string): Promise<void> => {
	const key = await env.composio.SESSION_API_KEY;
	if (!key) throw new Error('COMPOSIO_SESSION_API_KEY is not set');

	// Investigation machines are org-owned but not created as shared; `all` reaches them.
	await Boxd.setSecret('COMPOSIO_SESSION_KEY', key, {
		scope: 'all',
		domains: [...new Set([...COMPOSIO_SESSION_SECRET_DOMAINS, ...(mcpHost ? [mcpHost] : [])])],
	});
};
