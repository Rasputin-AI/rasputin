import { TRIAGE_LLM } from '~core/constants';
import { logger } from '~core/logger';
import { VercelAiGateway } from '~integrations/server';
import { TRIAGE_HEADLINE_MAX_OUTPUT_TOKENS, TRIAGE_TEMPERATURE } from '../config/detection-config';
import { parseTriageHeadlines } from './parse-triage-headlines';
import { HEADLINE_SYSTEM_PROMPT } from './triage-prompt';
import type { TriageModelInput } from './triage-verdict-types';

export const headlineTriageChunk = async (
	inputs: TriageModelInput[],
	contextId: string,
): Promise<{
	headlines: Map<string, string>;
	inputTokens: number;
	outputTokens: number;
}> => {
	const response = await VercelAiGateway.converse({
		system: HEADLINE_SYSTEM_PROMPT,
		user: JSON.stringify(inputs, null, 2),
		temperature: TRIAGE_TEMPERATURE,
		maxTokens: TRIAGE_HEADLINE_MAX_OUTPUT_TOKENS,
		modelId: TRIAGE_LLM.modelId,
	});

	const headlines = parseTriageHeadlines(response.text);

	logger.debug('Headlined triage chunk', contextId, {
		groupCount: inputs.length,
		headlineCount: headlines.size,
	});

	return {
		headlines,
		inputTokens: response.inputTokens ?? 0,
		outputTokens: response.outputTokens ?? 0,
	};
};
