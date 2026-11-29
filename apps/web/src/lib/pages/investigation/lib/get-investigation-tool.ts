import type { ConversationToolPart } from '~db/schemas';
import { isRecord } from '~utils/is-record';

export type InvestigationTool = ReturnType<typeof getInvestigationTool>;

export const getInvestigationTool = (part: ConversationToolPart) => {
	const { input, output, error, metadata } = part.details;
	const display = isRecord(metadata.display) ? metadata.display : {};
	const status =
		part.status === 'succeeded' ? 'completed' : part.status === 'failed' ? 'error' : part.status;
	const tool = part.name;
	let label = tool || 'Tool';
	let subject = part.title;
	switch (part.kind) {
		case 'file':
			label = display.type === 'directory' || tool === 'list' ? 'Browse directory' : 'Read file';
			subject = part.path || part.title;
			break;
		case 'search':
			label = tool === 'glob' ? 'Find files' : 'Search code';
			subject = part.pattern || part.title || part.path || '';
			break;
		case 'command':
			label = 'Run command';
			subject =
				typeof input.description === 'string'
					? input.description
					: part.command?.split('\n')[0] || part.title;
			break;
		case 'patch':
			label = tool === 'write' ? 'Write file' : 'Edit code';
			subject =
				part.files.length > 1
					? `${part.files.length} files`
					: part.files[0]?.path || part.path || 'Code changes';
			break;
	}
	return {
		kind: part.kind,
		tool,
		label,
		subject,
		status,
		running: status === 'running' || status === 'pending',
		input,
		metadata,
		display,
		files: part.files,
		exit: part.exit_code,
		output,
		error: error ?? '',
		command: part.command ?? '',
		patch:
			typeof metadata.diff === 'string'
				? metadata.diff
				: typeof input.patchText === 'string'
					? input.patchText
					: '',
	};
};
