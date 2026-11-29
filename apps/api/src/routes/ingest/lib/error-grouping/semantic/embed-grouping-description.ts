import { VercelAiGateway } from '~integrations/server';
import { INGEST_EMBEDDING_TIMEOUT_MS } from '../constants';

export const embedGroupingDescription = async (
	description: string,
): Promise<{ embedding: number[]; inputTokens: number }> => {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), INGEST_EMBEDDING_TIMEOUT_MS);
	try {
		const result = await VercelAiGateway.embed({
			value: description,
			abortSignal: controller.signal,
		});
		return { embedding: result.embedding, inputTokens: result.inputTokens ?? 0 };
	} finally {
		clearTimeout(timeout);
	}
};
