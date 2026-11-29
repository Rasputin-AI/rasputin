import { describe, expect, test } from 'bun:test';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { resolveManifestSources } from '../lib/resolve-manifest-sources';

type ResolverClient = Parameters<typeof resolveManifestSources>[0]['client'];

const manifest = (sourceRoots?: InstrumentationManifestContent['sourceRoots']) =>
	({
		schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
		...(sourceRoots ? { sourceRoots } : {}),
		sources: [
			{
				packageName: '@example/service',
				packageRelativePath: 'src/index.ts',
			},
		],
	}) satisfies InstrumentationManifestContent;

const client = {
	getRepositoryTreeAtRef: async () => ({
		paths: [
			'apps/api/package.json',
			'apps/api/src/index.ts',
			'examples/api/package.json',
			'examples/api/src/index.ts',
		],
		truncated: false,
	}),
	getFileAtRef: async (_repo: string, path: string) =>
		path.endsWith('/package.json')
			? { content: JSON.stringify({ name: '@example/service' }) }
			: { error: { code: 'not_found' as const, message: 'not found' } },
} as unknown as ResolverClient;

describe('manifest source resolution', () => {
	test('never guesses between duplicate packages and accepts an explicit logical mapping', async () => {
		const ambiguous = await resolveManifestSources({
			manifest: manifest(),
			repoFullName: 'owner/repo',
			release: 'ambiguous-release',
			client,
		});

		expect(ambiguous.verification).toMatchObject({
			status: 'ambiguous',
			verified: 0,
			packages: [],
			unresolved: [
				{
					reason: 'ambiguous',
					candidates: ['apps/api/src/index.ts', 'examples/api/src/index.ts'],
				},
			],
		});

		const mapped = await resolveManifestSources({
			manifest: manifest({ packages: { '@example/service': 'apps/api' } }),
			repoFullName: 'owner/repo',
			release: 'mapped-release',
			client,
		});

		expect(mapped.verification).toEqual({
			status: 'verified',
			verified: 1,
			unresolved: [],
			packages: [{ packageName: '@example/service', repositoryRoot: 'apps/api' }],
		});
		expect(mapped.manifest.sources[0]?.repositoryPath).toBe('apps/api/src/index.ts');
	});

	test('records commit_not_found when GitHub has no commit for the release SHA', async () => {
		const missing = await resolveManifestSources({
			manifest: manifest(),
			repoFullName: 'owner/repo',
			release: 'e5cf278f9622aea6ceffa6a49baf7bd6d43c9746',
			client: {
				getRepositoryTreeAtRef: async () => ({
					error: {
						code: 'commit_not_found' as const,
						message: 'No commit found for SHA: e5cf278f9622aea6ceffa6a49baf7bd6d43c9746',
					},
				}),
				getFileAtRef: client.getFileAtRef,
			} as unknown as ResolverClient,
		});

		expect(missing.verification).toEqual({
			status: 'commit_not_found',
			verified: 0,
			unresolved: [],
			packages: [],
		});
		expect(missing.manifest.sources[0]?.packageRelativePath).toBe('src/index.ts');
		expect(missing.manifest.sources[0]?.repositoryPath).toBeUndefined();
	});
});
