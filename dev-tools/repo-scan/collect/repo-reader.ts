import { posix } from 'node:path';
import type { AppFacts } from '../facts-schema';
import { listFiles, readLines, resolveInRepo } from '../repo-files';

export type PackageJson = {
	name?: string;
	packageManager?: string;
	workspaces?: string[] | { packages?: string[] };
	scripts?: Record<string, string>;
	engines?: Record<string, string>;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
};

export type Evidence = NonNullable<AppFacts['runtime']>['evidence'][number];

export type RepoReader = ReturnType<typeof createRepoReader>;

const SKIPPED_DIRECTORY = /^(node_modules|\.git|dist|build|out|fixtures|__fixtures__|examples)$/;

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export const createRepoReader = (repoDir: string) => {
	const files = listFiles(repoDir, SKIPPED_DIRECTORY);

	const lines = (file: string): string[] => {
		const path = resolveInRepo(repoDir, file);

		if (!path) {
			return [];
		}

		return readLines(path) ?? [];
	};

	/** The first matching line, optionally searching only from a section heading onwards. */
	const lineOf = (file: string, pattern: RegExp, section?: RegExp): number | undefined => {
		const content = lines(file);

		let start = 0;

		if (section) {
			start = content.findIndex((line) => section.test(line));
		}

		const index = content.findIndex((line, at) => at >= start && pattern.test(line));

		if (index < 0) {
			return undefined;
		}

		return index + 1;
	};

	const keyEvidence = (file: string, key: string, section: string): Evidence => {
		const keyPattern = new RegExp(`"${escapeRegExp(key)}"\\s*:`);
		const sectionPattern = new RegExp(`"${section}"\\s*:`);

		return { file, line: lineOf(file, keyPattern, sectionPattern) };
	};

	const readPackage = (directory: string): PackageJson | undefined => {
		const file = posix.join(directory, 'package.json');
		const content = lines(file).join('\n');

		if (!content) {
			return undefined;
		}

		try {
			return JSON.parse(content) as PackageJson;
		} catch {
			console.warn(`Skipping invalid ${file}`);
			return undefined;
		}
	};

	return { repoDir, files, lines, lineOf, keyEvidence, readPackage };
};
