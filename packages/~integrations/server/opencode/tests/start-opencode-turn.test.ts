import { beforeEach, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';
import type { ConversationMessageSchema } from '~db/schemas';
import { getConversationPromptId, getPromptId } from '../lib/get-prompt-id';
import type { OpenCodeClient } from '../opencode-client';

const acknowledge = mock(async () => {});
const marker = mock(async () => ({ success: true }));
mock.module(
	resolve(import.meta.dir, '../../../../~db/services/conversations-service/index.ts'),
	() => ({
		Conversations: {
			acknowledgePrompt: acknowledge,
			loadTurn: async () => null,
		},
	}),
);
mock.module('../../boxd/boxd', () => ({ Boxd: { execMachine: marker } }));
const { startTurn } = await import('../lib/start-turn');

const prompt: ConversationMessageSchema = {
	id: '00000000-0000-4000-8000-000000000000',
	conversation_id: 'conversation',
	position: '1',
	reply_to_message_id: null,
	role: 'user',
	sender_type: 'system',
	sender_user_id: null,
	sender_agent_key: null,
	status: 'pending',
	created_at: new Date(),
	updated_at: new Date(),
	started_at: null,
	completed_at: null,
	model_id: null,
	error: null,
	source_message_ids: [],
	content: { version: 1, parts: [{ type: 'text', id: 'text', text: 'Investigate' }] },
};
const turn: Parameters<typeof startTurn>[1] = {
	prompt,
	reply: {
		...prompt,
		id: 'reply',
		position: '2',
		reply_to_message_id: prompt.id,
		role: 'assistant',
		sender_type: 'agent',
		sender_agent_key: 'rasputin',
	},
};
const native = { info: { id: getPromptId(prompt) }, parts: [] };

beforeEach(() => {
	acknowledge.mockClear();
	marker.mockReset();
	marker.mockImplementation(async () => ({ success: true }));
});

test('retrying a confirmed handoff reuses the native turn and its stable identifier', async () => {
	const send = mock(async (..._args: Parameters<OpenCodeClient['prompt']>) => {});
	const client = { getMessage: async () => native, prompt: send } as unknown as Parameters<
		typeof startTurn
	>[0]['client'];
	await startTurn(
		{ conversationId: 'conversation', machineId: 'machine', sessionId: 'session', client },
		turn,
	);
	expect(send).not.toHaveBeenCalled();
	expect(acknowledge).toHaveBeenCalledWith('conversation', prompt.id, native.info.id);
	expect(getConversationPromptId(native.info.id)).toBe(prompt.id);
});

test('a lost prompt response is reconciled, and a missing plugin record cannot confirm launch', async () => {
	let delivered = false;
	const send = mock(async (..._args: Parameters<OpenCodeClient['prompt']>) => {
		delivered = true;
		throw new Error('Connection reset');
	});
	const client = {
		getMessage: async () => (delivered ? native : null),
		prompt: send,
	} as unknown as Parameters<typeof startTurn>[0]['client'];
	const workspace = {
		conversationId: 'conversation',
		machineId: 'machine',
		sessionId: 'session',
		client,
	};
	await startTurn(workspace, turn);
	expect(send).toHaveBeenCalledTimes(1);
	expect(send.mock.calls[0]).toContain(native.info.id);
	marker.mockImplementation(async () => ({ success: false }));
	await expect(startTurn(workspace, turn)).rejects.toThrow('completion plugin');
});
