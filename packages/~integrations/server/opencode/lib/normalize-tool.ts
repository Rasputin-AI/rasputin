import {
	type ConversationPart,
	type ConversationToolPart,
	type ConversationToolStatus,
	conversationTodoSchema,
} from '~db/schemas';
import { isRecord } from '~utils/is-record';

const kinds: Record<string, ConversationToolPart['kind']> = {
	read: 'file',
	list: 'file',
	glob: 'search',
	grep: 'search',
	bash: 'command',
	apply_patch: 'patch',
	edit: 'patch',
	write: 'patch',
};

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const path = (value: unknown): string => text(value).replace(/^\/repo\//, '');
const count = (value: unknown): number | null =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;

const toolStatus = (status: unknown, exit: number | null): ConversationToolStatus => {
	if (status === 'error' || (exit !== null && exit !== 0)) return 'failed';
	if (status === 'completed') return 'succeeded';
	if (status === 'running' || status === 'pending') return status;
	return 'unknown';
};

export const normalizeTool = (
	part: Record<string, unknown>,
	identity: Pick<ConversationPart, 'id' | 'source'>,
): ConversationPart => {
	if (
		typeof part.tool !== 'string' ||
		!isRecord(part.state) ||
		(part.state.input !== undefined && !isRecord(part.state.input)) ||
		(part.state.metadata !== undefined && !isRecord(part.state.metadata)) ||
		(part.state.output !== undefined && typeof part.state.output !== 'string') ||
		(part.state.error !== undefined && typeof part.state.error !== 'string')
	) {
		return { ...identity, type: 'unknown', kind: 'tool', payload: part };
	}

	const state = part.state;
	const input = isRecord(state.input) ? state.input : {};
	const metadata = isRecord(state.metadata) ? state.metadata : {};
	const display = isRecord(metadata.display) ? metadata.display : {};
	const exit =
		typeof metadata.exit === 'number' && Number.isInteger(metadata.exit) ? metadata.exit : null;
	const status = toolStatus(state.status, exit);
	const name = text(part.tool);

	const details = {
		input,
		output: text(metadata.output) || text(state.output),
		error: text(state.error) || null,
		metadata,
	};

	if (name === 'todowrite' || name === 'todoread') {
		const todos = conversationTodoSchema.array().safeParse(metadata.todos ?? input.todos);
		if (todos.success) {
			return { ...identity, type: 'todos', name, status, items: todos.data, details };
		}
		// Preserve unfamiliar todo payloads as a regular tool instead of losing their items.
	}

	const filePath = path(display.path) || path(input.filePath) || path(input.path);

	const files = (Array.isArray(metadata.files) ? metadata.files : [])
		.filter(isRecord)
		.map((file) => ({
			path: path(file.relativePath) || path(file.filePath),
			patch: text(file.patch),
			additions: count(file.additions),
			deletions: count(file.deletions),
		}));

	const patch = text(metadata.diff) || text(input.patchText);

	if (!files.length && patch) {
		files.push({ path: filePath, patch, additions: null, deletions: null });
	}

	return {
		...identity,
		type: 'tool',
		name,
		kind: kinds[name] ?? 'other',
		status,
		title: text(state.title),
		path: filePath || null,
		command: text(input.command) || null,
		pattern: text(input.pattern) || null,
		exit_code: exit,
		files,
		details,
	};
};
