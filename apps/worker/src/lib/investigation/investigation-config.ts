import { INVESTIGATION_LLM } from '~core/constants';
import env from '~env';

export const REPO_ROOT = '/repo';
export const RESULT_PATH = '.rasputin/result.json';
export const GIT_PATHSPEC = ['.', ':!.rasputin'] as const;
export const CLONE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
export const CLONE_HISTORY_DEPTH = 500;

export const OPENCODE_PROMPT =
	'Follow .rasputin/instructions.md. Begin from the recorded execution. Write .rasputin/result.json before finishing. Keep diagnosis.summary, diagnosis.mechanism, and remediation.summary short enough to scan at 2am. Include patch_summary describing the final code changes in one sentence, or null if none.';

export const OPENCODE_MODEL = `${INVESTIGATION_LLM[env.ENVIRONMENT].gateway}/${INVESTIGATION_LLM[env.ENVIRONMENT].modelId}`;

export const OPENCODE_CONFIG = {
	$schema: 'https://opencode.ai/config.json',
	model: OPENCODE_MODEL,
	tools: {
		skill: false,
	},
	permission: {
		'*': 'allow',
		question: 'deny',
		skill: 'deny',
		bash: {
			'*': 'allow',
			'git commit': 'deny',
			'git commit *': 'deny',
			'git push': 'deny',
			'git push *': 'deny',
		},
		read: {
			'*': 'allow',
			'*.env': 'deny',
			'*.env.*': 'deny',
			'*.env.example': 'allow',
		},
	},
	provider: {
		[INVESTIGATION_LLM[env.ENVIRONMENT].gateway]: {
			options: {
				apiKey: '{env:AI_GATEWAY_API_KEY}',
			},
			models: {
				[INVESTIGATION_LLM[env.ENVIRONMENT].modelId]: {
					options: {
						reasoningEffort: 'low',
						// Nested: a top-level `only` would be sent as openai.only and ignored.
						gateway: {
							only: [INVESTIGATION_LLM[env.ENVIRONMENT].provider],
							zeroDataRetention: true,
						},
					},
				},
			},
		},
	},
};
