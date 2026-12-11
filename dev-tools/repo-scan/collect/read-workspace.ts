import { posix } from 'node:path';
import type { RepoReader } from './repo-reader';

type PnpmWorkspace = {
	packages?: string[];
	catalog?: Record<string, string>;
	catalogs?: Record<string, Record<string, string>>;
};

export type Workspace = ReturnType<typeof readWorkspace>;

const matchesAny = (directory: string, patterns: string[]): boolean =>
	patterns.some((pattern) => new Bun.Glob(pattern.replace(/\/$/, '')).match(directory));

export const readWorkspace = (reader: RepoReader) => {
	const rootPackage = reader.readPackage('.');
	const pnpmYaml = reader.lines('pnpm-workspace.yaml').join('\n');
	const pnpm = (Bun.YAML.parse(pnpmYaml) ?? {}) as PnpmWorkspace;

	let rootWorkspaces = rootPackage?.workspaces ?? [];

	if (!Array.isArray(rootWorkspaces)) {
		rootWorkspaces = rootWorkspaces.packages ?? [];
	}

	const patterns = [...rootWorkspaces, ...(pnpm.packages ?? [])];
	const included = patterns.filter((pattern) => !pattern.startsWith('!'));

	const excluded = patterns
		.filter((pattern) => pattern.startsWith('!'))
		.map((pattern) => pattern.slice(1));

	const monorepo = included.length > 0;

	const isMember = (directory: string): boolean => {
		if (!monorepo || directory === '.') {
			return true;
		}

		return matchesAny(directory, included) && !matchesAny(directory, excluded);
	};

	const packageDirectories = reader.files
		.filter((file) => posix.basename(file) === 'package.json')
		.map((file) => posix.dirname(file))
		.filter(isMember);

	const lookUpCatalog = (dependency: string, spec: string): string | undefined => {
		if (!spec.startsWith('catalog:')) {
			return spec;
		}

		const catalog = spec.slice('catalog:'.length);

		if (catalog === '' || catalog === 'default') {
			return pnpm.catalog?.[dependency];
		}

		return pnpm.catalogs?.[catalog]?.[dependency];
	};

	/** The version range a dependency declares, or `null` when it is not a version number. */
	const declaredVersion = (dependency: string, spec: string): string | null => {
		const version = lookUpCatalog(dependency, spec);

		if (!version || !/^[\^~>=v\s]*\d/.test(version)) {
			return null;
		}

		return version;
	};

	return { rootPackage, monorepo, packageDirectories, declaredVersion };
};
