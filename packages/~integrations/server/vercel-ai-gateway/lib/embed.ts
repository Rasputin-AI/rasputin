import { embed } from 'ai';
import { EMBEDDING_LLM } from '~core/constants';

export const embedText = async (input: {
	value: string;
	abortSignal?: AbortSignal;
}): Promise<{
	embedding: number[];
	inputTokens: number | null;
}> => {
	const result = await embed({
		model: EMBEDDING_LLM.modelId,
		value: input.value,
		abortSignal: input.abortSignal,
	});

	return {
		embedding: result.embedding,
		inputTokens: result.usage.tokens ?? null,
	};
};
