import { quotePosixShell } from './quote-posix-shell';

export const resolveExecCommand = (command: string | string[], cwd?: string): string | string[] => {
	if (!cwd) return command;

	const script = typeof command === 'string' ? command : command.map(quotePosixShell).join(' ');

	return ['sh', '-lc', `cd ${quotePosixShell(cwd)} && ${script}`];
};
