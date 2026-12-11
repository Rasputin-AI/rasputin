import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Repo = { owner: string; name: string; fullName: string };

const GITHUB_URL =
	/^https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]*)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/;

export const parseGithubUrl = (url: string): Repo | undefined => {
	const [, owner, name] = url.match(GITHUB_URL) ?? [];

	if (!owner || !name || name === '.' || name === '..') {
		return undefined;
	}

	return { owner, name, fullName: `${owner}/${name}` };
};

const git = (args: string[]): string => {
	const result = Bun.spawnSync(['git', ...args], {
		// No prompts or stored credentials: only public repositories can be scanned.
		env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' },
		stderr: 'pipe',
	});

	if (!result.success) {
		throw new Error(`git failed: ${result.stderr.toString().trim()}`);
	}

	return result.stdout.toString().trim();
};

const shallowClone = (repo: Repo, directory: string): void => {
	const config = [
		'credential.helper=',
		// Symlinks are checked out as plain files so nothing can point outside the clone.
		'core.symlinks=false',
		'core.longpaths=true',
	].flatMap((setting) => ['-c', setting]);

	const url = `https://github.com/${repo.fullName}.git`;

	git([...config, 'clone', '--depth', '1', '--no-tags', '--quiet', url, directory]);
};

/** Clones once and reuses the checkout, so facts and counts describe the same commit. */
export const cloneRepo = (repo: Repo, options: { fresh: boolean }) => {
	const folderName = `${repo.owner}__${repo.name}`;

	// The clone stays outside this monorepo, so no tool here ever builds, tests or loads its files.
	const repoDir = join(tmpdir(), 'rasputin-repo-scan', folderName, 'repo');

	// The facts and report are ours, so they live where they are easy to open. Git ignores them.
	const resultsDir = join(import.meta.dir, 'repo-scan-results', folderName);

	if (options.fresh) {
		rmSync(repoDir, { recursive: true, force: true });
		rmSync(resultsDir, { recursive: true, force: true });
	}

	mkdirSync(resultsDir, { recursive: true });

	if (!existsSync(repoDir)) {
		shallowClone(repo, repoDir);
	}

	const commitSha = git(['-C', repoDir, 'rev-parse', 'HEAD']);

	return { resultsDir, repoDir, commitSha };
};
