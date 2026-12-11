import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeSource, type SourceFunctionCounts } from '@rasputin-ai/node/analyze';
import { listFiles } from './repo-files';

const SKIPPED_DIRECTORY =
	/^(node_modules|\.git|dist|build|out|coverage|generated|\.next|\.svelte-kit|\.output|\.vercel|tests?|__tests__|__mocks__)$/;

const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const NON_PRODUCTION_FILE = /\.d\.[cm]?ts$|\.(test|spec|stories)\./;

export const listSourceFiles = (repoDir: string, sourceRoots: string[]): string[] => {
	const files = sourceRoots.flatMap((root) => {
		const rootDirectory = join(repoDir, root);

		return listFiles(rootDirectory, SKIPPED_DIRECTORY)
			.filter((file) => SOURCE_FILE.test(file) && !NON_PRODUCTION_FILE.test(file))
			.map((file) => join(rootDirectory, file));
	});

	// Source roots may overlap.
	return [...new Set(files)];
};

export const countFunctions = (files: string[]) => {
	const counts: SourceFunctionCounts = { total: 0, instrumentable: 0, skippedByReason: {} };
	let failedFiles = 0;

	for (const file of files) {
		try {
			const result = analyzeSource(readFileSync(file, 'utf8'), file);

			counts.total += result.total;
			counts.instrumentable += result.instrumentable;

			for (const [reason, count] of Object.entries(result.skippedByReason)) {
				counts.skippedByReason[reason] = (counts.skippedByReason[reason] ?? 0) + count;
			}
		} catch {
			failedFiles += 1;
		}
	}

	return { counts, failedFiles };
};
