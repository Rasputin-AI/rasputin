import type { ExecResult } from '@boxd-sh/sdk';
import { SANDBOX_MAX_EXEC_TIMEOUT_MS } from '~core/constants';
import { getBoxdSdk } from './init-boxd-client';
import { resolveExecCommand } from './resolve-exec-command';

/**
 * One-shot exec. The SDK has no `cwd`; it is emulated with `sh -lc`.
 *
 * A timed-out call asks Boxd to SIGTERM then SIGKILL the remote process
 * group. That is best-effort: a transport failure after the request is
 * sent does not prove the process is gone.
 */
export const execMachine = async (
	id: string,
	request: {
		command: string | string[];
		env?: Record<string, string>;
		cwd?: string;
		timeoutMs?: number;
	},
): Promise<ExecResult> => {
	return await getBoxdSdk().machines.exec(id, {
		command: resolveExecCommand(request.command, request.cwd),
		env: request.env,
		timeout: request.timeoutMs ?? SANDBOX_MAX_EXEC_TIMEOUT_MS,
	});
};
