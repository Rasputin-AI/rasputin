import { expect, test } from 'bun:test';
import { conversationContentSchema } from '~db/schemas';
import { normalizeMessage } from '../lib/normalize-message';
import type { OpenCodeMessage } from '../lib/types';

const message = (parts: Record<string, unknown>[]): OpenCodeMessage => ({
	info: { id: 'message', role: 'assistant', time: { created: 100, completed: 200 } },
	parts,
});
const agent = { type: 'agent', agent_key: 'investigator' } as const;

test('provider roles never substitute for authenticated author identity', () => {
	const prompt = message([{ id: 'prompt', type: 'text', text: 'Investigate this failure.' }]);
	prompt.info.role = 'user';

	const automatic = normalizeMessage(prompt, { type: 'system' });
	const human = normalizeMessage(prompt, { type: 'user', user_id: 'user-123' });
	expect(automatic.role).toBe('user');
	expect(automatic.sender_type).toBe('system');
	expect(automatic.sender_user_id).toBeNull();
	expect(human.sender_type).toBe('user');
	expect(human.sender_user_id).toBe('user-123');
	expect(human.content).toEqual(automatic.content);
});

test('failed commands and recorded diffs retain their results and native references', () => {
	const patch = '@@ -1 +1 @@\n-old\n+new\n';
	const native = message([
		{ id: 'reasoning', type: 'reasoning', text: '   ' },
		{
			id: 'command',
			type: 'tool',
			tool: 'bash',
			state: {
				status: 'completed',
				input: { command: 'bun test' },
				output: 'One assertion failed',
				metadata: { exit: 1 },
			},
		},
		{
			id: 'edit',
			type: 'tool',
			tool: 'edit',
			state: {
				status: 'completed',
				input: { filePath: '/repo/src/limit.ts' },
				metadata: { diff: patch },
			},
		},
	]);
	native.info.providerID = 'provider';
	native.info.modelID = 'model';
	native.info.tokens = { input: 100, output: 20, reasoning: 5, cache: { read: 40, write: 10 } };
	native.info.cost = 0.01;

	const result = normalizeMessage(native, agent);
	expect(conversationContentSchema.safeParse(result.content).success).toBe(true);
	expect(result.sender_agent_key).toBe('investigator');
	expect(result.model_id).toBe('model');
	expect(result.content.parts).toHaveLength(2);
	const [command, edit] = result.content.parts;
	expect(command?.type === 'tool' && command.status).toBe('failed');
	expect(command?.type === 'tool' && command.details.output).toBe('One assertion failed');
	expect(command?.source).toEqual({ message_id: 'message', part_id: 'command' });
	expect(edit?.type === 'tool' && edit.files[0]).toEqual({
		path: 'src/limit.ts',
		patch,
		additions: null,
		deletions: null,
	});
});

test('todo metadata takes precedence and unfamiliar todo shapes remain inspectable', () => {
	const part = {
		id: 'todos',
		type: 'tool',
		tool: 'todowrite',
		state: {
			status: 'completed',
			input: { todos: [{ content: 'Verify the fix', status: 'pending' }] },
			metadata: { todos: [{ content: 'Verify the fix', status: 'completed' }] },
		},
	};
	const normalized = normalizeMessage(message([part]), agent).content.parts[0];
	expect(normalized?.type === 'todos' && normalized.items).toEqual([
		{ content: 'Verify the fix', status: 'completed' },
	]);

	const changed = {
		...part,
		state: { ...part.state, metadata: { todos: [{ description: 'New shape', status: 'done' }] } },
	};
	const fallback = normalizeMessage(message([changed]), agent).content.parts[0];
	expect(fallback?.type).toBe('tool');
	expect(fallback?.type === 'tool' && fallback.details.metadata).toEqual(changed.state.metadata);
});

test('new parts and changed tool outputs survive normalization without fabricated success', () => {
	const parts = [
		{ id: 'future', type: 'future-attachment', uri: 'artifact:123' },
		{
			id: 'tool',
			type: 'tool',
			tool: 'new-tool',
			state: { output: { result: 'New output shape' } },
		},
	];
	const content = normalizeMessage(message(parts), agent).content;
	expect(conversationContentSchema.safeParse(content).success).toBe(true);
	expect(content.parts.map((part) => part.type)).toEqual(['unknown', 'unknown']);
	expect(content.parts.flatMap((part) => (part.type === 'unknown' ? [part.payload] : []))).toEqual(
		parts,
	);
});
