import type { ConversationUsage } from '~core/data-types';
import { isRecord } from '~utils/is-record';
import type { OpenCodeMessage } from './types';

const count = (value: unknown) => {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
};

export const getUsage = (messages: OpenCodeMessage[]): ConversationUsage => {
	const usage = {
		inputTokens: 0,
		outputTokens: 0,
		cacheReadTokens: 0,
		cacheWriteTokens: 0,
		requestCount: 0,
	};

	for (const part of messages.flatMap((message) => message.parts)) {
		if (part.type !== 'step-finish' || !isRecord(part.tokens)) continue;
		const cache = isRecord(part.tokens.cache) ? part.tokens.cache : {};
		usage.inputTokens += count(part.tokens.input);
		usage.outputTokens += count(part.tokens.output) + count(part.tokens.reasoning);
		usage.cacheReadTokens += count(cache.read);
		usage.cacheWriteTokens += count(cache.write);
		usage.requestCount++;
	}

	return usage;
};
