import { posix } from 'node:path';
import { detectApp, looksLikeApp } from './detect-app';
import { detectPackageManager } from './detect-package-manager';
import { DOCKERFILE } from './detect-runtime';
import { readWorkspace } from './read-workspace';
import { createRepoReader } from './repo-reader';

/** Everything the tool can read directly. A reviewer completes the rest. */
export const collectFacts = (repoDir: string) => {
	const reader = createRepoReader(repoDir);
	const workspace = readWorkspace(reader);

	const apps = workspace.packageDirectories.flatMap((directory) => {
		const manifest = reader.readPackage(directory);

		if (!manifest || !looksLikeApp(reader, workspace, directory, manifest)) {
			return [];
		}

		return [detectApp(reader, workspace, directory, manifest)];
	});

	const dockerfiles = reader.files.filter((file) => DOCKERFILE.test(posix.basename(file)));

	return {
		monorepo: workspace.monorepo,
		packageManager: detectPackageManager(reader, workspace),
		apps,
		hints: { dockerfiles },
	};
};
