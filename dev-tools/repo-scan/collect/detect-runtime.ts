import { posix } from 'node:path';
import type { AppFacts } from '../facts-schema';
import type { Evidence, PackageJson, RepoReader } from './repo-reader';

type Runtime = 'node' | 'bun';

export const DOCKERFILE = /^(Dockerfile|Containerfile)(\..+)?$|\.(Dockerfile|Containerfile)$/;

const VERSION_FILES: Record<Runtime, string[]> = {
	node: ['.nvmrc', '.node-version'],
	bun: ['.bun-version'],
};

const detected = (name: Runtime, version: string | null, evidence: Evidence) => ({
	value: { name, version },
	source: 'detected' as const,
	evidence: [evidence],
});

/** The last `FROM node:` or `FROM bun:` stage of a Dockerfile in the app's own folder. */
const fromDockerfile = (reader: RepoReader, directory: string): AppFacts['runtime'] => {
	const dockerfiles = reader.files.filter(
		(file) => posix.dirname(file) === directory && DOCKERFILE.test(posix.basename(file)),
	);

	for (const file of dockerfiles) {
		let runtime: AppFacts['runtime'] = null;

		for (const [index, line] of reader.lines(file).entries()) {
			const image = line.match(/^\s*FROM\s+(?:--\S+\s+)*(\S+)/i)?.[1];
			const [, name, version] = image?.match(/(?:^|\/)(node|bun):(\d+(?:\.\d+){0,2})/) ?? [];

			if (name && version) {
				runtime = detected(name as Runtime, version, { file, line: index + 1 });
			}
		}

		if (runtime) {
			return runtime;
		}
	}

	return null;
};

/** A version file in the app's folder wins over one at the repository root. */
const fromVersionFile = (
	reader: RepoReader,
	directory: string,
	name: Runtime,
): AppFacts['runtime'] => {
	const candidates = [directory, '.'].flatMap((folder) =>
		VERSION_FILES[name].map((fileName) => posix.join(folder, fileName)),
	);

	for (const file of candidates) {
		const version = reader.lines(file)[0]?.trim().replace(/^v/, '');

		if (version && /^\d/.test(version)) {
			return detected(name, version, { file, line: 1 });
		}
	}

	return null;
};

/** Precedence: the app's Dockerfile, then a version file, then an exact `engines` entry. */
export const detectRuntime = (
	reader: RepoReader,
	directory: string,
	manifest: PackageJson,
): AppFacts['runtime'] => {
	const startsWithBun = /(^|\s)bun(\s|$)/.test(manifest.scripts?.start ?? '');
	const docker = fromDockerfile(reader, directory);

	if (docker && (!startsWithBun || docker.value.name === 'bun')) {
		return docker;
	}

	let name: Runtime = 'node';

	if (startsWithBun) {
		name = 'bun';
	}

	const versionFile = fromVersionFile(reader, directory, name);

	if (versionFile) {
		return versionFile;
	}

	const packageFile = posix.join(directory, 'package.json');
	const exactEngine = manifest.engines?.[name]?.match(/^v?(\d+(\.\d+){0,2})$/)?.[1];

	if (exactEngine) {
		return detected(name, exactEngine, reader.keyEvidence(packageFile, name, 'engines'));
	}

	// A Bun start command names the runtime even when nothing pins its version.
	if (startsWithBun) {
		return detected(name, null, reader.keyEvidence(packageFile, 'start', 'scripts'));
	}

	return null;
};
