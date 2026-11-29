import { expect, test } from 'bun:test';
import type { InvestigationSessionSchema } from '~core/data-types';
import type { ConversationPart } from '~db/schemas';
import {
	applyInvestigationSessionEvent,
	mergeInvestigationHistory,
} from '../apply-investigation-session-event';
import { message } from './conversation-fixtures';

const session: InvestigationSessionSchema = {
	conversationId: 'conversation',
	messages: [message('latest', [], 'assistant', '5')],
	revisions: [],
	before: '5',
	workspaceReady: true,
	status: { type: 'busy' },
	readOnly: false,
	canSendMessage: false,
};

test('reconnection preserves paginated history and replaces the active reply with its stored completion', () => {
	const older = message('older', [], 'user', '2');
	const loaded = { ...session, messages: [older, ...session.messages], before: null };
	const latest = message(
		'latest',
		[{ id: 'answer', type: 'text', text: 'Verified.' }],
		'assistant',
		'5',
	);
	const updated = applyInvestigationSessionEvent(loaded, {
		type: 'session.snapshot',
		properties: { ...session, messages: [latest], status: { type: 'idle' }, canSendMessage: true },
	});
	expect(updated?.messages).toEqual([older, latest]);
	expect(updated?.before).toBeNull();
	expect(updated?.canSendMessage).toBe(true);
	expect(mergeInvestigationHistory(null, session)).toBe(session);
});

test('live updates cannot replace a message from another conversation', () => {
	const foreign = { ...session.messages[0]!, conversation_id: 'foreign' };
	expect(
		applyInvestigationSessionEvent(session, {
			type: 'message.updated',
			properties: { message: foreign },
		}),
	).toBe(session);
});

test('partial todo events preserve the list until its new contents arrive', () => {
	const part: Extract<ConversationPart, { type: 'todos' }> = {
		id: 'todos',
		type: 'todos',
		name: 'todowrite',
		status: 'succeeded',
		items: [{ content: 'Verify the fix', status: 'in_progress' }],
		details: { input: {}, output: '', error: null, metadata: {} },
	};
	const current = { ...session, messages: [message('latest', [part])] };
	const during = applyInvestigationSessionEvent(current, {
		type: 'message.part.updated',
		properties: { messageId: 'latest', part: { ...part, status: 'running', items: [] } },
	});
	expect(during?.messages[0]?.content.parts[0]).toMatchObject({
		items: part.items,
		status: 'running',
	});

	const after = applyInvestigationSessionEvent(during, {
		type: 'message.part.updated',
		properties: { messageId: 'latest', part: { ...part, items: [] } },
	});
	expect(after?.messages[0]?.content.parts[0]).toMatchObject({ items: [], status: 'succeeded' });
});
