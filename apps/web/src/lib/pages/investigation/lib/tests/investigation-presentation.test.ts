import { expect, test } from 'bun:test';
import type {
	ConversationPart,
	ConversationRevisionSchema,
	ConversationToolPart,
} from '~db/schemas';
import { describeInvestigationTool } from '../describe-investigation-tool';
import { getInvestigationTool } from '../get-investigation-tool';
import { groupInvestigationMessages } from '../group-investigation-messages';
import { parseInvestigationDiff } from '../parse-investigation-diff';
import { message } from './conversation-fixtures';

const details = { input: {}, output: '', error: null, metadata: {} };
const tool = (
	id: string,
	name: string,
	kind: ConversationToolPart['kind'],
	extra: Partial<ConversationToolPart> = {},
): ConversationToolPart => ({
	id,
	type: 'tool',
	name,
	kind,
	status: 'succeeded',
	title: '',
	path: null,
	command: null,
	pattern: null,
	exit_code: null,
	files: [],
	details,
	...extra,
});
const todos = (
	id: string,
	status: 'in_progress' | 'completed',
): Extract<ConversationPart, { type: 'todos' }> => ({
	id,
	type: 'todos',
	name: 'todowrite',
	status: 'succeeded',
	details,
	items: [{ content: 'Verify the fix', status }],
});

test('OpenCode and Git diffs preserve the same changes and line numbers', () => {
	const hunk =
		'@@ -15,2 +15,2 @@\n const limit = 10;\n-assertLimit(units, limit);\n+assertLimit(amount, limit);\n';
	const git = parseInvestigationDiff(`diff --git a/src/limit.ts b/src/limit.ts\n${hunk}`, '');
	const native = parseInvestigationDiff(
		`Index: /repo/src/limit.ts\n--- /repo/src/limit.ts\n+++ /repo/src/limit.ts\n${hunk}`,
		'src/limit.ts',
	);
	expect(native[0]?.hunks).toEqual(git[0]?.hunks);
	expect(native[0]?.hunks[0]?.lines.at(-1)?.new_line).toBe(16);
});

test('command labels distinguish successful checks from failed checks without claiming recovery', () => {
	const command = {
		...tool('check', 'bash', 'command'),
		command: 'bun test',
		exit_code: 1,
		status: 'failed' as const,
	};
	expect(describeInvestigationTool(getInvestigationTool(command)).title).toBe('Checks failed');
	expect(
		describeInvestigationTool(
			getInvestigationTool({ ...command, status: 'succeeded', exit_code: 0 }),
		).title,
	).toBe('Ran checks');
});

test('each stored reply keeps its own todo list and empty reasoning does not interrupt exploration', () => {
	const first = todos('first', 'in_progress');
	const completed = todos('completed', 'completed');
	const entries = groupInvestigationMessages([
		message('initial', [
			first,
			tool('read', 'read', 'file'),
			{ id: 'empty', type: 'reasoning', text: ' ' },
			tool('search', 'glob', 'search'),
			completed,
		]),
		message(
			'question',
			[{ id: 'question-text', type: 'text', text: 'Check another case.' }],
			'user',
		),
		message('reply', [todos('next', 'in_progress')]),
	]);
	expect(entries.map((entry) => entry.type)).toEqual(['tasks', 'exploration', 'message', 'tasks']);
	expect(entries[0]?.type === 'tasks' && entries[0].part).toBe(completed);
	expect(entries[0]?.id).toBe('initial:todos');
	expect(first.items[0]?.status).toBe('in_progress');
});

test('an unfinished todo update keeps the existing list and its identity', () => {
	const first = todos('first', 'in_progress');
	const updating = { ...todos('updating', 'completed'), status: 'running' as const, items: [] };
	const before = groupInvestigationMessages([message('reply', [first])]);
	const during = groupInvestigationMessages([message('reply', [first, updating])]);
	const after = groupInvestigationMessages([
		message('reply', [first, todos('updating', 'completed')]),
	]);

	expect(during).toEqual(before);
	expect(after[0]?.id).toBe(before[0]?.id);
	expect(after[0]?.type === 'tasks' && after[0].part.items[0]?.status).toBe('completed');
});

test('the initial report keeps its revision while follow-ups use the agent response', () => {
	const revisions = [
		{ id: 'revision-1', kind: 'report' },
		{ id: 'revision-2', kind: 'report' },
		{ id: 'fix-1', kind: 'fix' },
		{ id: 'fix-2', kind: 'fix' },
	] as ConversationRevisionSchema[];
	const system = { ...message('prompt', [], 'user'), sender_type: 'system' as const };
	const entries = groupInvestigationMessages(
		[
			system,
			{
				...message('initial', [
					{ id: 'report-1', type: 'report', revision_id: 'revision-1', fix_revision_id: 'fix-1' },
				]),
				reply_to_message_id: system.id,
			},
			message('question', [{ id: 'question-text', type: 'text', text: 'Refine it.' }], 'user'),
			{
				...message('reply', [
					{ id: 'answer', type: 'text', text: 'Updated the function.' },
					{ id: 'report-2', type: 'report', revision_id: 'revision-2', fix_revision_id: null },
				]),
				reply_to_message_id: 'question',
			},
			message('code-only', [{ id: 'fix-2', type: 'fix', revision_id: 'fix-2' }]),
		],
		revisions,
	);
	expect(entries.map((entry) => entry.type)).toEqual(['report', 'message', 'message']);
	expect(
		entries.filter((entry) => entry.type === 'report').map((entry) => entry.revision.id),
	).toEqual(['revision-1']);
});

test('fix revisions are not timeline entries', () => {
	const entries = groupInvestigationMessages(
		[message('reply', [{ id: 'fix-2', type: 'fix', revision_id: 'fix-2' }])],
		[{ id: 'fix-2', kind: 'fix' } as ConversationRevisionSchema],
	);
	expect(entries).toEqual([]);
});
