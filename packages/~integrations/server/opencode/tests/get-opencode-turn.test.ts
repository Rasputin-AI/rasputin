import { expect, test } from 'bun:test';
import { getTurn } from '../lib/get-turn';
import { getUsage } from '../lib/get-usage';
import { projectEvent } from '../lib/project-event';
import type { OpenCodeMessage } from '../lib/types';

const native = (
	id: string,
	role: 'user' | 'assistant',
	parts: OpenCodeMessage['parts'] = [],
): OpenCodeMessage => ({
	info: { id, role, time: { created: 1, completed: 2 } },
	parts,
});

test('an unacknowledged follow-up cannot reuse the previous turn or its usage', () => {
	const previous = [native('prompt-1', 'user'), native('answer-1', 'assistant')];
	expect(getTurn(previous, null, 'prompt-1')).toBeNull();
	const history = [
		...previous,
		native('prompt-2', 'user'),
		native('answer-2', 'assistant'),
		native('prompt-3', 'user'),
		native('answer-3', 'assistant'),
	];
	expect(
		getTurn(history, 'prompt-2', 'prompt-1')?.messages.map((message) => message.info.id),
	).toEqual(['answer-2']);
	const turn = getTurn(history.slice(0, 4), null, 'prompt-1');
	expect(turn?.prompt.info.id).toBe('prompt-2');
});

test('usage counts provider requests once including cached and reasoning tokens', () => {
	const usage = getUsage([
		native('answer', 'assistant', [
			{
				type: 'step-finish',
				tokens: { input: 10, output: 5, reasoning: 3, cache: { read: 20, write: 2 } },
			},
			{ type: 'text', text: 'Result', tokens: { input: 999 } },
		]),
	]);
	expect(usage).toEqual({
		inputTokens: 10,
		outputTokens: 8,
		cacheReadTokens: 20,
		cacheWriteTokens: 2,
		requestCount: 1,
	});
});

test('live parts use Rasputin reply IDs and preserve empty reasoning until streamed text arrives', () => {
	const ids = new Set<string>();
	projectEvent(
		{ type: 'message.updated', properties: { info: { id: 'native-answer', role: 'assistant' } } },
		'reply',
		ids,
	);
	const part = projectEvent(
		{
			type: 'message.part.updated',
			properties: {
				part: {
					id: 'reasoning',
					messageID: 'native-answer',
					type: 'reasoning',
					text: '',
				},
			},
		},
		'reply',
		ids,
	);
	expect(part?.type).toBe('message.part.updated');
	if (part?.type === 'message.part.updated') {
		expect(part.properties.messageId).toBe('reply');
		expect(part.properties.part.type).toBe('reasoning');
	}
	expect(
		projectEvent(
			{
				type: 'message.part.delta',
				properties: {
					messageID: 'native-answer',
					partID: 'reasoning',
					field: 'text',
					delta: 'Checking the invariant.',
				},
			},
			'reply',
			ids,
		),
	).toEqual({
		type: 'message.text.delta',
		properties: {
			messageId: 'reply',
			partId: 'reasoning',
			delta: 'Checking the invariant.',
		},
	});
	expect(
		projectEvent(
			{
				type: 'message.part.delta',
				properties: {
					messageID: 'foreign-answer',
					partID: 'reasoning',
					field: 'text',
					delta: 'Foreign',
				},
			},
			'reply',
			ids,
		),
	).toBeNull();
});
