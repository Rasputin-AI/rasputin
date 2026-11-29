import { Boxd } from '~integrations/server';
import { execOrThrow } from './exec-or-throw';

const DIRS = ['/home/boxd/.config/opencode', '/home/boxd/.opencode'] as const;

export const seedOpenCodePluginLock = async (machineId: string): Promise<void> => {
	const printed = await Boxd.execMachine(machineId, { command: ['opencode', '--version'] });
	const version = printed.stdout.trim().replace(/^v/, '');
	if (!printed.success || !version) {
		const detail = printed.stderr.trim() || printed.stdout.trim() || `exit ${printed.exitCode}`;
		throw new Error(`Failed to read OpenCode version: ${detail}`);
	}

	const packageJson = JSON.stringify({ dependencies: { '@opencode-ai/plugin': version } });

	const lockfile = JSON.stringify({
		lockfileVersion: 3,
		packages: { '': { dependencies: { '@opencode-ai/plugin': version } } },
	});

	for (const dir of DIRS) {
		await execOrThrow(
			machineId,
			{ command: ['install', '-d', '-m', '755', `${dir}/node_modules`] },
			`Failed to create ${dir}/node_modules`,
		);
		await Boxd.uploadFile(machineId, `${dir}/package.json`, packageJson);
		await Boxd.uploadFile(machineId, `${dir}/package-lock.json`, lockfile);
	}
};
