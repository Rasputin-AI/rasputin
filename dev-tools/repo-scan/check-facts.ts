import type { Facts } from './facts-schema';
import { isDirectory, readLines, resolveInRepo } from './repo-files';

type Claim = {
	label: string;
	evidence: Array<{ file: string; line?: number }>;
};

const listClaims = (facts: Facts): Claim[] => {
	const claims: Claim[] = [];

	const add = (label: string, fact: { evidence: Claim['evidence'] } | null) => {
		if (fact) {
			claims.push({ label, evidence: fact.evidence });
		}
	};

	add('packageManager', facts.packageManager);

	for (const app of facts.apps) {
		add(`${app.path}: runtime`, app.runtime);
		add(`${app.path}: startCommand`, app.startCommand);
		add(`${app.path}: build`, app.build);
		add(`${app.path}: deployment`, app.deployment);

		for (const framework of app.frameworks) {
			add(`${app.path}: framework ${framework.value.name}`, framework);
		}

		for (const tool of app.observability) {
			add(`${app.path}: observability ${tool.value}`, tool);
		}
	}

	return claims;
};

const checkEvidence = (repoDir: string, { label, evidence }: Claim): string[] =>
	evidence.flatMap(({ file, line }) => {
		const path = resolveInRepo(repoDir, file);
		const content = path && readLines(path);

		if (!content) {
			return [`${label}: ${file} is not a file in the repository.`];
		}

		if (line && line > content.length) {
			return [`${label}: ${file} has no line ${line}.`];
		}

		return [];
	});

const checkDirectories = (repoDir: string, app: Facts['apps'][number]): string[] =>
	[app.path, ...app.sourceRoots].flatMap((directory) => {
		const path = resolveInRepo(repoDir, directory);

		if (path && isDirectory(path)) {
			return [];
		}

		return [`${app.path}: ${directory} is not a directory in the repository.`];
	});

/** Every claim must point at something that exists in the scanned commit. */
export const findFactProblems = (repoDir: string, facts: Facts): string[] => [
	...listClaims(facts).flatMap((claim) => checkEvidence(repoDir, claim)),
	...facts.apps.flatMap((app) => checkDirectories(repoDir, app)),
];
