import { readdirSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

/** Relative POSIX paths of every file under `root`, without entering skipped directories. */
export const listFiles = (root: string, skippedDirectory: RegExp, prefix = ''): string[] => {
	const entries = readdirSync(join(root, prefix), { withFileTypes: true });

	return entries.flatMap((entry) => {
		let path = entry.name;

		if (prefix) {
			path = `${prefix}/${entry.name}`;
		}

		if (entry.isFile()) {
			return [path];
		}

		if (!entry.isDirectory() || skippedDirectory.test(entry.name)) {
			return [];
		}

		return listFiles(root, skippedDirectory, path);
	});
};

/** Resolves a path from facts, refusing anything that leaves the repository. */
export const resolveInRepo = (repoDir: string, path: string): string | undefined => {
	const absolute = resolve(repoDir, path);
	const fromRoot = relative(resolve(repoDir), absolute);

	if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
		return undefined;
	}

	return absolute;
};

export const isDirectory = (path: string): boolean =>
	statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;

export const readLines = (path: string): string[] | undefined => {
	if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
		return undefined;
	}

	return readFileSync(path, 'utf8').split(/\r?\n/);
};
