import { ROUTES } from '~core/constants';
import { MCP_RESOURCE } from '~core/origin';
import { MCP_SECTIONS } from './documentation-page-toc';
import { publicSiteUrl } from './public-site-url';

export const mcpConnectPrompt = `Add the Rasputin MCP server to this coding agent.

Rasputin gives developers and coding agents runtime context from production: performance metrics, grouped errors, and recorded executions. The hosted MCP server lets the agent inspect organizations, projects, errors, investigations, execution metrics, and recordings, and start Capture for the next matching executions.

URL: ${MCP_RESOURCE}
Transport: Streamable HTTP
Auth: OAuth. The server supports dynamic client registration. Do not set an Authorization header or API key.

Configure the server in this agent's MCP settings, then complete the browser sign-in when prompted. Approve read and write access.

Docs: ${publicSiteUrl(ROUTES.web.documentation.mcp)}
`;

export const mcpCapabilities = [
	{
		title: 'Errors',
		description: 'Open groups, stacks, and the runtime state captured for an occurrence.',
	},
	{
		title: 'Metrics',
		description: 'Execution and function performance over time, including read-only SQL.',
	},
	{
		title: 'Recordings',
		description: 'Past recordings, or Capture for the next matching executions.',
	},
	{
		title: 'Investigations',
		description: 'The diagnosis, the suggested fix, and the conversation that produced them.',
	},
] as const;

type McpClientSnippet = {
	code: string;
	language: string;
	copyLabel: string;
	caption?: string;
};

export type McpClientGuide = {
	id: string;
	label: string;
	intro: string;
	command?: McpClientSnippet;
	config?: McpClientSnippet;
	after: string;
};

export const mcpClientGuides: McpClientGuide[] = [
	{
		id: MCP_SECTIONS.cursor.id,
		label: MCP_SECTIONS.cursor.label,
		intro: 'Settings → MCP, or put this in mcp.json:',
		config: {
			code: `{
  "mcpServers": {
    "rasputin": {
      "url": "${MCP_RESOURCE}"
    }
  }
}`,
			language: 'json',
			copyLabel: 'Copy Cursor config',
			caption: 'Project: .cursor/mcp.json. Global: ~/.cursor/mcp.json.',
		},
		after: 'The first time Cursor uses a Rasputin tool, it opens a browser so you can sign in.',
	},
	{
		id: MCP_SECTIONS.claude.id,
		label: MCP_SECTIONS.claude.label,
		intro: 'Add the server with the Claude Code CLI:',
		command: {
			code: `claude mcp add --transport http rasputin ${MCP_RESOURCE}`,
			language: 'bash',
			copyLabel: 'Copy Claude Code command',
		},
		after: 'Then /mcp to authenticate, or claude mcp login rasputin.',
	},
	{
		id: MCP_SECTIONS.codex.id,
		label: MCP_SECTIONS.codex.label,
		intro: 'CLI, or ~/.codex/config.toml:',
		command: {
			code: `codex mcp add rasputin --url ${MCP_RESOURCE}`,
			language: 'bash',
			copyLabel: 'Copy Codex command',
		},
		config: {
			code: `[mcp_servers.rasputin]
url = "${MCP_RESOURCE}"`,
			language: 'ini',
			copyLabel: 'Copy Codex config',
		},
		after: 'Then codex mcp login rasputin. Same config for the CLI and the IDE extension.',
	},
	{
		id: MCP_SECTIONS.opencode.id,
		label: MCP_SECTIONS.opencode.label,
		intro: 'CLI, or opencode.json:',
		command: {
			code: `opencode mcp add rasputin --url ${MCP_RESOURCE}`,
			language: 'bash',
			copyLabel: 'Copy OpenCode command',
		},
		config: {
			code: `{
  "mcp": {
    "servers": {
      "rasputin": {
        "type": "remote",
        "url": "${MCP_RESOURCE}"
      }
    }
  }
}`,
			language: 'json',
			copyLabel: 'Copy OpenCode config',
		},
		after: 'If it needs authentication, opencode mcp auth rasputin or /mcps.',
	},
	{
		id: MCP_SECTIONS.antigravity.id,
		label: MCP_SECTIONS.antigravity.label,
		intro:
			'Agent side panel → … → MCP Servers → Manage MCP Servers → View raw config, or edit mcp_config.json:',
		config: {
			code: `{
  "mcpServers": {
    "rasputin": {
      "serverUrl": "${MCP_RESOURCE}"
    }
  }
}`,
			language: 'json',
			copyLabel: 'Copy Antigravity config',
			caption: 'Global: ~/.gemini/config/mcp_config.json. Workspace: .agents/mcp_config.json.',
		},
		after:
			'In Customizations, click Authenticate next to rasputin and complete browser sign-in. Do not set an Authorization header.',
	},
	{
		id: MCP_SECTIONS.other.id,
		label: MCP_SECTIONS.other.label,
		intro: 'Any client that supports Streamable HTTP and OAuth:',
		config: {
			code: MCP_RESOURCE,
			language: 'plaintext',
			copyLabel: 'Copy MCP URL',
		},
		after: 'Do not set an Authorization header. On 401, the client should start OAuth.',
	},
];
