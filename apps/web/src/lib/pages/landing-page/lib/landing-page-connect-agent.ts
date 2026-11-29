import type { Attachment } from 'svelte/attachments';
import { ROUTES } from '~core/constants';
import { MCP_RESOURCE } from '~core/origin';
import { publicSiteUrl } from '../../docs/lib/public-site-url';

const agentOnboardingUrl = publicSiteUrl(ROUTES.web.agentOnboarding);

export type LandingPageConnectAgentClientId =
	| 'cursor'
	| 'claude'
	| 'codex'
	| 'opencode'
	| 'antigravity'
	| 'curl'
	| 'prompt';

type LandingPageConnectAgentClient = {
	id: LandingPageConnectAgentClientId;
	label: string;
	snippet: string;
	logoSrc?: string;
	invertLogo?: boolean;
};

export const LANDING_PAGE_CONNECT_AGENT_CLIENTS: LandingPageConnectAgentClient[] = [
	{
		id: 'prompt',
		label: 'Prompt',
		snippet: `Copy and paste this into your AI agent.

Read and follow ${agentOnboardingUrl}`,
	},
	{
		id: 'cursor',
		label: 'Cursor',
		logoSrc: '/logos/cursor_light-logo.svg',
		invertLogo: true,
		snippet: `{
  "mcpServers": {
    "rasputin": {
      "url": "${MCP_RESOURCE}"
    }
  }
}`,
	},
	{
		id: 'claude',
		label: 'Claude Code',
		logoSrc: '/logos/claude-ai-icon-logo.svg',
		snippet: `claude mcp add --transport http rasputin ${MCP_RESOURCE}`,
	},
	{
		id: 'codex',
		label: 'Codex',
		logoSrc: '/logos/openai_dark-logo.svg',
		invertLogo: true,
		snippet: `codex mcp add rasputin --url ${MCP_RESOURCE}`,
	},
	{
		id: 'opencode',
		label: 'OpenCode',
		logoSrc: '/logos/opencode-dark-logo.svg',
		invertLogo: true,
		snippet: `opencode mcp add rasputin --url ${MCP_RESOURCE}`,
	},
	{
		id: 'antigravity',
		label: 'Antigravity',
		logoSrc: '/logos/antigravity-logo.svg',
		snippet: `{
  "mcpServers": {
    "rasputin": {
      "serverUrl": "${MCP_RESOURCE}"
    }
  }
}`,
	},
	{
		id: 'curl',
		label: 'cURL',
		snippet: `curl -fsSL ${agentOnboardingUrl}`,
	},
];

export const LANDING_PAGE_DEFAULT_CONNECT_AGENT_CLIENT: LandingPageConnectAgentClientId = 'prompt';

export const nextConnectAgentClientId = (
	selectedId: LandingPageConnectAgentClientId,
	key: string,
): LandingPageConnectAgentClientId | undefined => {
	const index = LANDING_PAGE_CONNECT_AGENT_CLIENTS.findIndex((client) => client.id === selectedId);
	let nextIndex: number | undefined;

	if (key === 'ArrowRight' || key === 'ArrowDown') {
		nextIndex = index + 1;
	} else if (key === 'ArrowLeft' || key === 'ArrowUp') {
		nextIndex = index - 1;
	} else if (key === 'Home') {
		nextIndex = 0;
	} else if (key === 'End') {
		nextIndex = LANDING_PAGE_CONNECT_AGENT_CLIENTS.length - 1;
	}

	if (nextIndex === undefined) {
		return undefined;
	}

	const count = LANDING_PAGE_CONNECT_AGENT_CLIENTS.length;
	return LANDING_PAGE_CONNECT_AGENT_CLIENTS[((nextIndex % count) + count) % count]?.id;
};

export const attachSelectedTabMetrics = (
	selectedId: LandingPageConnectAgentClientId,
	onMetrics: (left: number, width: number) => void,
): Attachment => {
	return (element) => {
		const update = () => {
			const tab = element.querySelector<HTMLElement>(`#connect-agent-tab-${selectedId}`);
			if (!tab) {
				return;
			}

			onMetrics(tab.offsetLeft, tab.offsetWidth);
		};

		const observer = new ResizeObserver(update);
		observer.observe(element);
		update();
		return () => observer.disconnect();
	};
};

export const attachElementHeight = (
	onHeight: (height: number) => void,
): Attachment<HTMLElement> => {
	return (element) => {
		const update = () => {
			onHeight(element.offsetHeight);
		};

		const observer = new ResizeObserver(update);
		observer.observe(element);
		update();
		return () => observer.disconnect();
	};
};
