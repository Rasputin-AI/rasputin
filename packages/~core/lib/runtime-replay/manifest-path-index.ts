import type {
	InstrumentationManifestContent,
	InstrumentationManifestSourceFile,
} from '../../data-types';

export type ManifestPathIndex = {
	sourceRoots?: InstrumentationManifestContent['sourceRoots'];
	paths: Record<string, Record<string, string>>;
};

const packageKey = (packageName: string | undefined) => packageName ?? '';

const rememberPath = (
	paths: ManifestPathIndex['paths'],
	packageName: string | undefined,
	path: string | undefined,
	repositoryPath: string,
) => {
	if (!path) return;
	const pkg = packageKey(packageName);
	const files = paths[pkg] ?? {};
	files[path] = repositoryPath;
	paths[pkg] = files;
};

const buildPathIndexFromSources = (
	sources: readonly InstrumentationManifestSourceFile[],
	sourceRoots?: InstrumentationManifestContent['sourceRoots'],
): ManifestPathIndex => {
	const paths: ManifestPathIndex['paths'] = {};
	for (const source of sources) {
		const repositoryPath = source.repositoryPath;
		if (!repositoryPath) continue;
		rememberPath(paths, source.packageName, source.packageRelativePath, repositoryPath);
		rememberPath(paths, source.packageName, repositoryPath, repositoryPath);
	}

	return {
		...(sourceRoots ? { sourceRoots } : {}),
		paths,
	};
};

export const buildManifestPathIndex = (
	manifest: InstrumentationManifestContent,
): ManifestPathIndex => buildPathIndexFromSources(manifest.sources, manifest.sourceRoots);

export const lookupManifestRepositoryPath = (
	index: ManifestPathIndex | null | undefined,
	requested: { path: string; packageName?: string },
): string | undefined => {
	if (!index) return undefined;
	return index.paths[packageKey(requested.packageName)]?.[requested.path];
};
