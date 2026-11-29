import { Boxd } from '~integrations/server';

export const execOrThrow = async (
	machineId: string,
	request: {
		command: string | string[];
		cwd?: string;
		env?: Record<string, string>;
		timeoutMs?: number;
	},
	failed: string,
): Promise<void> => {
	const result = await Boxd.execMachine(machineId, request);
	if (result.success) return;

	const detail = result.stderr.trim() || result.stdout.trim() || `exit ${result.exitCode}`;
	throw new Error(`${failed}: ${detail}`);
};
