import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { listFiles } from './repo-files';

type Counts = {
	total: number;
	instrumentable: number;
	skippedByReason: Record<string, number>;
};

export type Analyzer = {
	SDK_VERSION: string;
	analyzeSource: (source: string, filePath: string) => Counts;
};

const SKIPPED_DIRECTORY =
	/^(node_modules|\.git|dist|build|out|coverage|generated|\.next|\.svelte-kit|\.output|\.vercel|tests?|__tests__|__mocks__)$/;

const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const NON_PRODUCTION_FILE = /\.d\.[cm]?ts$|\.(test|spec|stories)\./;

/** `RASPUTIN_SDK_ANALYZE` points at a local SDK build until `/analyze` is published. */
const analyzerSpecifier = (): string => {
	const localBuild = process.env.RASPUTIN_SDK_ANALYZE;

	if (!localBuild) {
		return '@rasputin-ai/node/analyze';
	}

	return pathToFileURL(resolve(localBuild)).href;
};

export const loadAnalyzer = async (): Promise<Analyzer> => {
	const specifier = analyzerSpecifier();

	try {
		return (await import(specifier)) as Analyzer;
	} catch (error) {
		throw new Error(
			`Could not load ${specifier}. Until @rasputin-ai/node publishes /analyze, build it in the SDK repo and set RASPUTIN_SDK_ANALYZE to packages/node/dist/analyze.js.`,
			{ cause: error },
		);
	}
};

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

export const countFunctions = (analyzer: Analyzer, files: string[]) => {
	const counts: Counts = { total: 0, instrumentable: 0, skippedByReason: {} };
	let failedFiles = 0;

	for (const file of files) {
		try {
			const result = analyzer.analyzeSource(readFileSync(file, 'utf8'), file);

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
