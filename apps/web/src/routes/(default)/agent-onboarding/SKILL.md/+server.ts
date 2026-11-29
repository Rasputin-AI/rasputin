import { agentOnboardingSkillMarkdown } from '$lib/pages/agent-onboarding/lib/agent-onboarding-skill';

export const GET = () =>
	new Response(agentOnboardingSkillMarkdown, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
		},
	});
