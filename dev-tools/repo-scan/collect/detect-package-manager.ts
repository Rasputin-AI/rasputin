import type { Facts } from '../facts-schema';
import type { Workspace } from './read-workspace';
import type { RepoReader } from './repo-reader';

type PackageManager = NonNullable<Facts['packageManager']>['value'];

const LOCKFILES: Array<[string, PackageManager]> = [
	['pnpm-lock.yaml', 'pnpm'],
	['bun.lock', 'bun'],
	['bun.lockb', 'bun'],
	['yarn.lock', 'yarn'],
	['package-lock.json', 'npm'],
];

/** The `packageManager` field wins over whichever lockfile is present. */
export const detectPackageManager = (
	reader: RepoReader,
	workspace: Workspace,
): Facts['packageManager'] => {
	const field = workspace.rootPackage?.packageManager;
	const declared = field?.match(/^(bun|npm|pnpm|yarn)@/)?.[1] as PackageManager | undefined;

	if (declared) {
		const line = reader.lineOf('package.json', /"packageManager"\s*:/);

		return {
			value: declared,
			source: 'detected',
			evidence: [{ file: 'package.json', line }],
		};
	}

	const lockfile = LOCKFILES.find(([file]) => reader.files.includes(file));

	if (!lockfile) {
		return null;
	}

	const [file, value] = lockfile;

	return { value, source: 'detected', evidence: [{ file }] };
};
