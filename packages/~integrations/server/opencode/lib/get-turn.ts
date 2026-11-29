import type { OpenCodeMessage } from './types';

const isPrompt = (message: OpenCodeMessage) =>
	message.info.role === 'user' &&
	message.info.summary !== true &&
	!message.parts.some((part) => part.type === 'compaction');

export const getTurn = (
	messages: OpenCodeMessage[],
	promptSourceId: string | null,
	previousPromptId: string | null,
) => {
	const promptIndex = promptSourceId
		? messages.findIndex((message) => message.info.id === promptSourceId)
		: messages.findLastIndex(isPrompt);

	const prompt = messages[promptIndex];
	if (prompt?.info.role !== 'user' || prompt.info.id === previousPromptId) return null;

	const nextPrompt = messages.findIndex(
		(message, index) => index > promptIndex && isPrompt(message),
	);

	return {
		prompt,
		superseded: nextPrompt !== -1,
		messages: messages
			.slice(promptIndex + 1, nextPrompt === -1 ? undefined : nextPrompt)
			.filter((message) => message.info.role === 'assistant'),
	};
};
