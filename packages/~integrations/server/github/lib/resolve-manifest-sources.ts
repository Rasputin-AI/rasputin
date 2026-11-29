import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import type {
	InstrumentationManifestContent,
	InstrumentationManifestSourceFile,
	SourceVerification,
} from '~core/data-types';
import { normalizeRepoFilePath } from '~core/lib';
import { instrumentationManifestSourceKey } from '~core/lib/instrumentation-manifest/instrumentation-manifest-source-key';
import type { Github } from '../github';

type RepositoryIndex = {
	paths: Set<string>;
	packageNames: Map<string, Promise<string | undefined>>;
	truncated: boolean;
};

type LoadedRepository =
	| { kind: 'ready'; index: RepositoryIndex }
	| { kind: 'commit_not_found' }
	| { kind: 'unavailable' };

type ResolveLocatedSourcesInput = {
	sources: InstrumentationManifestSourceFile[];
	sourceRoots?: InstrumentationManifestContent['sourceRoots'];
	repoFullName: string;
	release: string;
	client: Github;
};

type ResolveManifestSourcesInput = {
	manifest: InstrumentationManifestContent;
	repoFullName: string;
	release: string;
	client: Github;
};

type ResolveRepositorySourceInput = {
	source: InstrumentationManifestSourceFile;
	sourceRoots?: InstrumentationManifestContent['sourceRoots'];
	repoFullName: string;
	release: string;
	client: Github;
};

type Resolution =
	| { path: string }
	| {
			reason:
				| 'not_found'
				| 'ambiguous'
				| 'invalid_mapping'
				| 'github_unavailable'
				| 'commit_not_found';
			candidates?: string[];
	  };

const repositoryIndexCache = new Map<string, Promise<LoadedRepository>>();
const MAX_INDEX_CACHE_ENTRIES = 32;

const joinRepoPath = (root: string, path: string): string =>
	normalizeRepoFilePath(root ? `${root}/${path}` : path);

const loadRepositoryIndex = async (
	client: Github,
	repoFullName: string,
	release: string,
): Promise<LoadedRepository> => {
	const key = `${repoFullName}\0${release}`;
	const cached = repositoryIndexCache.get(key);
	if (cached) return cached;

	const pending = (async (): Promise<LoadedRepository> => {
		const tree = await client.getRepositoryTreeAtRef(repoFullName, release);
		if ('error' in tree) {
			if (tree.error.code === 'commit_not_found') return { kind: 'commit_not_found' };
			return { kind: 'unavailable' };
		}

		return {
			kind: 'ready',
			index: { paths: new Set(tree.paths), packageNames: new Map(), truncated: tree.truncated },
		};
	})();

	repositoryIndexCache.set(key, pending);
	void pending.then((loaded) => {
		if (loaded.kind === 'unavailable' && repositoryIndexCache.get(key) === pending) {
			repositoryIndexCache.delete(key);
		}
	});

	if (repositoryIndexCache.size > MAX_INDEX_CACHE_ENTRIES) {
		const oldest = repositoryIndexCache.keys().next().value;
		if (oldest !== undefined) repositoryIndexCache.delete(oldest);
	}

	return pending;
};

const unique = (values: string[]): string[] => [...new Set(values)];

const nearestPackageRoot = (repositoryPath: string, index: RepositoryIndex): string | undefined => {
	const parts = repositoryPath.split('/');
	parts.pop();
	while (true) {
		const root = parts.join('/');
		if (index.paths.has(joinRepoPath(root, 'package.json'))) return root;
		if (parts.length === 0) return undefined;
		parts.pop();
	}
};

const packageNameAtRoot = (
	root: string,
	index: RepositoryIndex,
	client: Github,
	repoFullName: string,
	release: string,
): Promise<string | undefined> => {
	const cached = index.packageNames.get(root);
	if (cached) return cached;

	const pending = client
		.getFileAtRef(repoFullName, joinRepoPath(root, 'package.json'), release)
		.then((file) => {
			if ('error' in file) {
				if (file.error.code === 'transient') index.packageNames.delete(root);
				return undefined;
			}
			try {
				const name = (JSON.parse(file.content) as { name?: unknown }).name;
				return typeof name === 'string' && name.trim() ? name.trim() : undefined;
			} catch {
				return undefined;
			}
		});
	index.packageNames.set(root, pending);
	return pending;
};

const resolveSource = async (
	source: InstrumentationManifestSourceFile,
	sourceRoots: InstrumentationManifestContent['sourceRoots'] | undefined,
	index: RepositoryIndex,
	client: Github,
	repoFullName: string,
	release: string,
): Promise<Resolution> => {
	const relativePath = normalizeRepoFilePath(source.packageRelativePath);
	if (!relativePath || relativePath.split('/').includes('..')) return { reason: 'not_found' };

	if (source.repositoryPath && index.paths.has(normalizeRepoFilePath(source.repositoryPath))) {
		return { path: normalizeRepoFilePath(source.repositoryPath) };
	}

	const configuredRoot =
		(source.packageName ? sourceRoots?.packages[source.packageName] : undefined) ??
		sourceRoots?.default;

	if (configuredRoot !== undefined) {
		const configuredPath = joinRepoPath(configuredRoot, relativePath);
		return index.paths.has(configuredPath)
			? { path: configuredPath }
			: { reason: 'invalid_mapping', candidates: [configuredPath] };
	}

	if (index.paths.has(relativePath)) return { path: relativePath };

	const suffix = `/${relativePath}`;
	const suffixCandidates = unique(
		[...index.paths].filter((path) => path === relativePath || path.endsWith(suffix)),
	);

	if (source.packageName) {
		const packageCandidates = await Promise.all(
			suffixCandidates.map(async (path) => {
				const root = nearestPackageRoot(path, index);
				if (root === undefined) return undefined;
				const packageName = await packageNameAtRoot(root, index, client, repoFullName, release);
				return packageName === source.packageName ? path : undefined;
			}),
		);
		const matchingCandidates = unique(
			packageCandidates.filter((path): path is string => path !== undefined),
		);
		if (matchingCandidates.length === 1) return { path: matchingCandidates[0] as string };
		if (matchingCandidates.length > 1) {
			return { reason: 'ambiguous', candidates: matchingCandidates };
		}
	}

	if (suffixCandidates.length === 1) return { path: suffixCandidates[0] as string };
	if (suffixCandidates.length > 1) return { reason: 'ambiguous', candidates: suffixCandidates };
	return { reason: index.truncated ? 'github_unavailable' : 'not_found' };
};

const repositoryRootOf = (source: InstrumentationManifestSourceFile): string | undefined => {
	const repo = source.repositoryPath;
	if (!repo) return undefined;
	const relative = source.packageRelativePath;
	if (repo === relative) return '.';
	const suffix = `/${relative}`;
	if (!repo.endsWith(suffix)) return undefined;
	return repo.slice(0, -suffix.length) || '.';
};

const packageMappings = (
	sources: InstrumentationManifestSourceFile[],
): SourceVerification['packages'] => {
	const mappings = new Map<string, { packageName?: string; repositoryRoot: string }>();
	for (const source of sources) {
		const repositoryRoot = repositoryRootOf(source);
		if (!repositoryRoot) continue;
		const key = `${source.packageName ?? ''}\0${repositoryRoot}`;
		if (mappings.has(key)) continue;
		mappings.set(key, {
			...(source.packageName ? { packageName: source.packageName } : {}),
			repositoryRoot,
		});
	}
	return [...mappings.values()];
};

const uniqueSources = (
	sources: InstrumentationManifestSourceFile[],
): Map<string, InstrumentationManifestSourceFile> =>
	new Map(sources.map((source) => [instrumentationManifestSourceKey(source), source]));

export const resolveLocatedSources = async (
	input: ResolveLocatedSourcesInput,
): Promise<{ sources: InstrumentationManifestSourceFile[]; verification: SourceVerification }> => {
	const loaded = await loadRepositoryIndex(input.client, input.repoFullName, input.release);
	const sources = uniqueSources(input.sources);

	if (loaded.kind === 'commit_not_found') {
		const verification: SourceVerification = {
			status: 'commit_not_found',
			verified: 0,
			unresolved: [],
			packages: [],
		};
		return { sources: [...sources.values()], verification };
	}

	if (loaded.kind !== 'ready') {
		const verification: SourceVerification = {
			status: 'unavailable',
			verified: 0,
			unresolved: [...sources.values()].map((source) => ({
				...(source.packageName ? { packageName: source.packageName } : {}),
				packageRelativePath: source.packageRelativePath,
				reason: 'github_unavailable',
			})),
			packages: [],
		};
		return { sources: [...sources.values()], verification };
	}

	const index = loaded.index;

	const resolvedBySource = new Map(
		await Promise.all(
			[...sources].map(
				async ([key, source]) =>
					[
						key,
						await resolveSource(
							source,
							input.sourceRoots,
							index,
							input.client,
							input.repoFullName,
							input.release,
						),
					] as const,
			),
		),
	);

	const withCanonicalPath = (
		source: InstrumentationManifestSourceFile,
	): InstrumentationManifestSourceFile => {
		const resolution = resolvedBySource.get(instrumentationManifestSourceKey(source));
		return resolution && 'path' in resolution
			? { ...source, repositoryPath: resolution.path }
			: source;
	};

	const unresolved = [...sources.values()].flatMap((source) => {
		const resolution = resolvedBySource.get(instrumentationManifestSourceKey(source));
		if (!resolution || 'path' in resolution) return [];
		return [
			{
				...(source.packageName ? { packageName: source.packageName } : {}),
				packageRelativePath: source.packageRelativePath,
				reason: resolution.reason,
				...(resolution.candidates ? { candidates: resolution.candidates } : {}),
			},
		];
	});

	const verified = sources.size - unresolved.length;

	let status: SourceVerification['status'] = 'partial';
	if (unresolved.length === 0) {
		status = 'verified';
	} else if (unresolved.some((issue) => issue.reason === 'ambiguous')) {
		status = 'ambiguous';
	} else if (unresolved.every((issue) => issue.reason === 'github_unavailable')) {
		status = 'unavailable';
	}

	const canonicalSources = [...sources.values()].map(withCanonicalPath);

	const verification = {
		status,
		verified,
		unresolved,
		packages: packageMappings(canonicalSources),
	} satisfies SourceVerification;

	return { sources: canonicalSources, verification };
};

export const resolveRepositorySource = async (
	input: ResolveRepositorySourceInput,
): Promise<Resolution> => {
	const loaded = await loadRepositoryIndex(input.client, input.repoFullName, input.release);
	if (loaded.kind === 'commit_not_found') return { reason: 'commit_not_found' };
	if (loaded.kind === 'unavailable') return { reason: 'github_unavailable' };

	return resolveSource(
		input.source,
		input.sourceRoots,
		loaded.index,
		input.client,
		input.repoFullName,
		input.release,
	);
};

export const resolveManifestSources = async (
	input: ResolveManifestSourcesInput,
): Promise<{ manifest: InstrumentationManifestContent; verification: SourceVerification }> => {
	const { sources, verification } = await resolveLocatedSources({
		sources: input.manifest.sources,
		sourceRoots: input.manifest.sourceRoots,
		repoFullName: input.repoFullName,
		release: input.release,
		client: input.client,
	});

	return {
		manifest: {
			schema_version: input.manifest.schema_version ?? INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
			...(input.manifest.sourceRoots ? { sourceRoots: input.manifest.sourceRoots } : {}),
			verification,
			sources,
		},
		verification,
	};
};
