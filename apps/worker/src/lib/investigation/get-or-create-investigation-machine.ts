import { createHash } from 'node:crypto';
import env from '~env';
import { Boxd, Github } from '~integrations/server';
import { execOrThrow } from './exec-or-throw';
import { CLONE_HISTORY_DEPTH, CLONE_TIMEOUT_MS, REPO_ROOT } from './investigation-config';
import { investigationEgressHosts } from './investigation-egress-hosts';
import { isGitMissingRemoteCommit, MissingGithubCommitError } from './missing-github-commit-error';

const quote = (value: string): string => `'${value.replaceAll("'", `'\\''`)}'`;

const investigationSnapshotName = (projectId: string, release: string): string => {
	const digest = createHash('sha256')
		.update(`${projectId}:${release}:d${CLONE_HISTORY_DEPTH}`)
		.digest('hex')
		.slice(0, 32);

	return `${env.ENVIRONMENT}-rdn-baseline-${digest}`;
};

const cloneRelease = async (
	machineId: string,
	repoFullName: string,
	release: string,
	githubInstallationId: number,
): Promise<void> => {
	const token = await Github.getInstallationToken(githubInstallationId);
	const remote = `https://github.com/${repoFullName}.git`;
	const quotedRoot = quote(REPO_ROOT);
	const quotedRemote = quote(remote);
	const quotedRelease = quote(release);
	const script = [
		'set -eu',
		// Exec runs as `boxd`, which cannot mkdir at /. Passwordless sudo is the documented default.
		`sudo -n mkdir -p ${quotedRoot}`,
		`sudo -n chown "$(id -un):$(id -gn)" ${quotedRoot}`,
		`git init ${quotedRoot}`,
		`(git -C ${quotedRoot} remote set-url origin ${quotedRemote} 2>/dev/null || git -C ${quotedRoot} remote add origin ${quotedRemote})`,
		`git -C ${quotedRoot} fetch --depth ${CLONE_HISTORY_DEPTH} origin ${quotedRelease}`,
		`git -C ${quotedRoot} checkout --detach FETCH_HEAD`,
		`HEAD=$(git -C ${quotedRoot} rev-parse HEAD)`,
		`WANT=$(git -C ${quotedRoot} rev-parse --verify ${quotedRelease}^{commit})`,
		'test "$HEAD" = "$WANT"',
	].join(' && ');

	try {
		await execOrThrow(
			machineId,
			{
				timeoutMs: CLONE_TIMEOUT_MS,
				env: {
					GIT_TERMINAL_PROMPT: '0',
					GIT_CONFIG_COUNT: '1',
					GIT_CONFIG_KEY_0: `url.https://x-access-token:${token}@github.com/.insteadOf`,
					GIT_CONFIG_VALUE_0: 'https://github.com/',
				},
				command: ['sh', '-lc', script],
			},
			'Failed to clone release',
		);
	} catch (error) {
		if (isGitMissingRemoteCommit(error)) throw new MissingGithubCommitError(release);
		throw error;
	}
};

export const getOrCreateInvestigationMachine = async (input: {
	name: string;
	machineId: string | null;
	onAllocated: (machineId: string) => Promise<void>;
	projectId: string;
	release: string;
	repoFullName: string;
	githubInstallationId: number;
}): Promise<{ id: string }> => {
	if (!env.features.sandboxInvestigations) {
		throw new Error('Sandbox investigations are not configured');
	}

	const snapshotName = investigationSnapshotName(input.projectId, input.release);
	const snapshot = await Boxd.findSnapshot(snapshotName);

	// A deterministic name recovers allocation even if the worker dies before recording its ID.
	const existing = await Boxd.findMachine(input.machineId ?? input.name);
	const machine =
		existing ??
		(snapshot
			? await Boxd.createMachineFromSnapshot({
					fromSnapshot: snapshot.id || snapshot.name,
					name: input.name,
					isolated: true,
				})
			: await Boxd.createMachine({ name: input.name, isolated: true }));

	// Record ownership before expensive preparation so retries and resolution cleanup can find it.
	await input.onAllocated(machine.id);
	await Boxd.setAutoHibernateTimeout(machine.id, 2 * 60);
	// Snapshots do not keep allowlists; re-apply after create and restore.
	// github.com stays reachable because clone (and retries) run after this.
	await Boxd.setEgressAllow(machine.id, investigationEgressHosts());

	if (snapshot && !existing) return machine;

	const checkout = await Boxd.execMachine(machine.id, {
		command: ['git', '-C', REPO_ROOT, 'rev-parse', 'HEAD'],
	});

	if (!checkout.success || checkout.stdout.trim() !== input.release) {
		await cloneRelease(machine.id, input.repoFullName, input.release, input.githubInstallationId);
	}

	if (!snapshot) {
		try {
			await Boxd.saveSnapshot(machine.id, snapshotName);
		} catch (error) {
			if (!(await Boxd.findSnapshot(snapshotName))) throw error;
		}
	}

	return machine;
};
