import type { getInvestigationTool } from './get-investigation-tool';

type Tool = ReturnType<typeof getInvestigationTool>;
type Labels = { running: string; completed: string; error: string };

const runtimes = new Map([
	['bun', 'Bun'],
	['node', 'Node.js'],
	['python', 'Python'],
	['python3', 'Python'],
]);

const describeCommand = (command: string): Labels => {
	if (/^git\s+status\b/.test(command)) {
		return {
			running: 'Checking repository changes',
			completed: 'Checked repository changes',
			error: 'Repository check failed',
		};
	}

	if (/^git\s+diff\b/.test(command)) {
		return {
			running: 'Reviewing changes',
			completed: 'Reviewed changes',
			error: 'Change review failed',
		};
	}

	const executable = command.split(/\s+/)[0] ?? '';
	const runtime = runtimes.get(executable);

	if (runtime && /^\S+\s+--version\b/.test(command)) {
		return {
			running: `Checking ${runtime} version`,
			completed: `Checked ${runtime} version`,
			error: `${runtime} version check failed`,
		};
	}

	if (/^(bun|npm|pnpm|yarn)\s+(run\s+)?(test|check|typecheck|lint)\b/.test(command)) {
		return { running: 'Running checks', completed: 'Ran checks', error: 'Checks failed' };
	}

	return {
		running: runtime ? `Running a ${runtime} script` : 'Running a command',
		completed: runtime ? `Ran a ${runtime} script` : 'Ran a command',
		error: runtime ? `${runtime} script failed` : 'Command failed',
	};
};

export const describeInvestigationTool = (tool: Tool) => {
	let labels: Labels;
	const target =
		tool.kind === 'file' ? tool.subject : tool.subject.split('/').at(-1) || tool.subject;

	switch (tool.kind) {
		case 'command':
			labels = describeCommand(tool.command.trim());
			break;
		case 'patch':
			labels =
				tool.subject === '.rasputin/result.json'
					? {
							running: 'Writing investigation result',
							completed: 'Wrote investigation result',
							error: 'Could not write investigation result',
						}
					: {
							running: `Updating ${target}`,
							completed: `Updated ${target}`,
							error: `Could not update ${target}`,
						};
			break;
		case 'file': {
			const directory = tool.display.type === 'directory' || tool.tool === 'list';
			labels = {
				running: `${directory ? 'Browsing' : 'Reading'} ${target}`,
				completed: `${directory ? 'Browsed' : 'Read'} ${target}`,
				error: `Could not ${directory ? 'browse' : 'read'} ${target}`,
			};
			break;
		}
		case 'search':
			labels =
				tool.tool === 'glob'
					? { running: 'Finding files', completed: 'Found files', error: 'File search failed' }
					: { running: 'Searching code', completed: 'Searched code', error: 'Code search failed' };
			break;
		default:
			labels = {
				running: `Using ${tool.label}`,
				completed: `Used ${tool.label}`,
				error: `${tool.label} failed`,
			};
	}

	const status =
		tool.status === 'completed' ? 'completed' : tool.status === 'error' ? 'error' : 'running';
	const description =
		typeof tool.input.description === 'string' ? tool.input.description.trim() : '';
	const title =
		tool.kind === 'command' && description
			? `${description}${tool.status === 'error' ? ' — failed' : ''}`
			: labels[status];

	return { title };
};
