import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE, ROUTES } from '~core/constants';
import { WEB_ORIGIN } from '~core/origin';
import type { McpContext } from '../mcp-auth';
import { runMcpTool } from '../tool-result';

export const RASPUTIN_ONBOARDING_SKILL_URL = `${WEB_ORIGIN}${ROUTES.web.agentOnboarding}`;

const outputSchema = z.object({
	url: z.string(),
	instruction: z.string(),
});

export const registerGetOnboardingSkillTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_onboarding_skill',
		{
			description:
				'Install Rasputin in an application: SDK, instrumentation, release SHA, and MCP. Returns the URL of the onboarding skill. Fetch that markdown and follow it. Use this when adding Rasputin to a codebase.',
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async () =>
			runMcpTool(context, 'get_onboarding_skill', async () => ({
				url: RASPUTIN_ONBOARDING_SKILL_URL,
				instruction:
					'Fetch this markdown URL and follow it to install Rasputin, configure releases, and set up instrumentation.',
			})),
	);
};
