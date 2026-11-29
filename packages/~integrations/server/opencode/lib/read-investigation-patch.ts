import { Boxd } from '../../boxd/boxd';
import { CAPTURE_REPO_PATCH_SCRIPT } from './capture-repo-patch-script';

export const readInvestigationPatch = async (
	machineId: string,
	baseSha = 'HEAD',
): Promise<string> => {
	const result = await Boxd.execMachine(machineId, {
		cwd: '/repo',
		command: ['sh', '-lc', CAPTURE_REPO_PATCH_SCRIPT],
		env: { RASPUTIN_BASE_SHA: baseSha },
	});

	if (!result.success) {
		throw new Error(`Failed to read investigation patch: ${result.stderr || result.exitCode}`);
	}

	return result.stdout;
};
