import env from '~env';
import { Boxd, OpenCodeClient, quotePosixShell } from '~integrations/server';
import { sleep } from '~utils/async';
import { readComposioSessionPlaceholder } from './bind-composio-session-key';
import { execOrThrow } from './exec-or-throw';
import { getCompletionOrigin } from './get-completion-origin';
import { OPENCODE_CONFIG, REPO_ROOT } from './investigation-config';
import { seedOpenCodePluginLock } from './seed-opencode-plugin-lock';

const SERVER_PORT = 4096;
const CONFIG_DIRECTORY = '/home/boxd/.config/rasputin';
const ENV_PATH = `${CONFIG_DIRECTORY}/opencode.env`;
const UNIT_PATH = `${CONFIG_DIRECTORY}/rasputin-opencode.service`;
const START_TIMEOUT_MS = 60_000; // 1 minute

const SERVER_UNIT = `[Unit]
Description=Rasputin OpenCode workspace
After=network.target

[Service]
User=boxd
WorkingDirectory=${REPO_ROOT}
Environment=HOME=/home/boxd
ExecStart=/bin/bash -lc '. ${ENV_PATH}; exec opencode serve --hostname 0.0.0.0 --port ${SERVER_PORT}'
Restart=on-failure
RestartSec=2

[Install]
WantedBy=multi-user.target
`;

export const startOpenCodeServer = async (
	machineId: string,
	conversationId: string,
	composioMcpUrl?: string | null,
): Promise<{ url: string; composioSessionKey: string | null }> => {
	const callbackOrigin = getCompletionOrigin();
	const apiKey = await env.vercel.AI_GATEWAY_API_KEY;
	if (!apiKey) throw new Error('AI_GATEWAY_API_KEY is not set');
	const password = await OpenCodeClient.getServerPassword(machineId);
	const serverUrl = await Boxd.ensureHttpProxy(machineId, 'opencode', SERVER_PORT);
	const pluginPath = `${CONFIG_DIRECTORY}/completion-plugin.js`;

	const composioSessionKey = composioMcpUrl
		? await readComposioSessionPlaceholder(machineId, new URL(composioMcpUrl).hostname)
		: null;

	const serverEnv = {
		AI_GATEWAY_API_KEY: apiKey,
		...(composioSessionKey ? { COMPOSIO_SESSION_KEY: composioSessionKey } : {}),
		OPENCODE_CONFIG_CONTENT: JSON.stringify({
			...OPENCODE_CONFIG,
			plugin: [`file://${pluginPath}`],
		}),
		RASPUTIN_COMPLETION_URL: `${callbackOrigin}/investigations/workspaces/${conversationId}/completion`,
		RASPUTIN_COMPLETION_TOKEN: await OpenCodeClient.getCompletionToken(conversationId, machineId),
		RASPUTIN_WORKSPACE_URL: serverUrl,
		RASPUTIN_MACHINE_ID: machineId,
		OPENCODE_DISABLE_AUTOUPDATE: '1',
		// Repo opencode.json/MCP and models.dev/LSP fetches hang behind the isolated allowlist.
		OPENCODE_DISABLE_PROJECT_CONFIG: '1',
		OPENCODE_DISABLE_MODELS_FETCH: '1',
		OPENCODE_DISABLE_LSP_DOWNLOAD: '1',
		OPENCODE_DISABLE_DEFAULT_PLUGINS: '1',
		OPENCODE_DISABLE_EXTERNAL_SKILLS: '1',
		OPENCODE_SERVER_PASSWORD: password,
	};

	// Keep credentials outside the repository, readable only by the service user.
	await execOrThrow(
		machineId,
		{
			command: ['install', '-d', '-m', '700', CONFIG_DIRECTORY],
		},
		'Failed to create OpenCode configuration directory',
	);

	await Boxd.uploadFile(
		machineId,
		ENV_PATH,
		Object.entries(serverEnv)
			.map(([key, value]) => `export ${key}=${quotePosixShell(value)}`)
			.join('\n'),
	);

	await Boxd.uploadFile(machineId, pluginPath, await OpenCodeClient.buildCompletionPlugin());
	// Isolated egress drops registry.npmjs.org; OpenCode waits on that install before POST /session.
	await seedOpenCodePluginLock(machineId);
	// Boxd's image ships OpenCode skills (run-automations, neon) that steer the
	// agent to `run`/CLI on isolated machines that have neither.
	await execOrThrow(
		machineId,
		{
			command: [
				'rm',
				'-rf',
				'/home/boxd/.config/opencode/skills',
				'/home/boxd/.opencode/skills',
				'/home/boxd/.claude/skills',
				'/home/boxd/.agents/skills',
			],
		},
		'Failed to remove OpenCode image skills',
	);
	await Boxd.uploadFile(machineId, UNIT_PATH, SERVER_UNIT);
	await execOrThrow(
		machineId,
		{
			command: [
				'sh',
				'-lc',
				[
					`chmod 600 ${ENV_PATH}`,
					`sudo -n install -m 644 ${UNIT_PATH} /etc/systemd/system/rasputin-opencode.service`,
					'sudo -n systemctl daemon-reload',
					'sudo -n systemctl enable rasputin-opencode.service',
					'sudo -n systemctl restart rasputin-opencode.service',
				].join(' && '),
			],
		},
		'Failed to start OpenCode server',
	);

	// Named proxies allow API traffic to wake hibernated machines without a browser check.
	const client = new OpenCodeClient(serverUrl, password);

	const deadline = Date.now() + START_TIMEOUT_MS;
	while (Date.now() < deadline) {
		try {
			if ((await client.health()).healthy) return { url: serverUrl, composioSessionKey };
		} catch {
			// The process and HTTPS route can take a moment to become ready.
		}
		await sleep(0.5);
	}

	throw new Error('OpenCode server did not become healthy');
};
