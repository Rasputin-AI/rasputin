import { generateText } from 'ai';

const DEFAULT_TEMPERATURE = 0.1;
const DEFAULT_MAX_TOKENS = 8192;

export const converse = async (input: {
	system: string;
	user: string;
	temperature?: number;
	maxTokens?: number;
	modelId: string;
}): Promise<{
	text: string;
	inputTokens: number | null;
	outputTokens: number | null;
}> => {
	const result = await generateText({
		model: input.modelId,
		system: input.system,
		prompt: input.user,
		temperature: input.temperature ?? DEFAULT_TEMPERATURE,
		maxOutputTokens: input.maxTokens ?? DEFAULT_MAX_TOKENS,
		providerOptions: {
			gateway: { caching: 'auto' as const },
			// Headlines are extractive; disable Gemini thinking so Flash stays cheap and fast.
			google: { thinkingConfig: { thinkingBudget: 0 } },
		},
	});

	return {
		text: result.text.trim(),
		inputTokens: result.usage.inputTokens ?? null,
		outputTokens: result.usage.outputTokens ?? null,
	};
};
