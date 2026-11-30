import { describe, expect, test } from 'bun:test';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '../../constants/instrumentation-manifest-schema-version';
import type { InstrumentationManifestContent } from '../../data-types';
import {
	buildManifestPathIndex,
	joinManifestSourceRoot,
	lookupManifestRepositoryPath,
} from './manifest-path-index';

const manifest = (): InstrumentationManifestContent => ({
	schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
	sourceRoots: { packages: { web: 'apps/web' } },
	sources: [
		{
			packageName: 'web',
			packageRelativePath: 'src/a.ts',
			repositoryPath: 'apps/web/src/a.ts',
		},
	],
});

describe('manifest-path-index', () => {
	test('looks up a package-relative path for the same package name', () => {
		const index = buildManifestPathIndex(manifest());
		expect(lookupManifestRepositoryPath(index, { path: 'src/a.ts', packageName: 'web' })).toBe(
			'apps/web/src/a.ts',
		);
	});

	test('looks up an already-resolved repository path for the same package name', () => {
		const index = buildManifestPathIndex(manifest());
		expect(
			lookupManifestRepositoryPath(index, {
				path: 'apps/web/src/a.ts',
				packageName: 'web',
			}),
		).toBe('apps/web/src/a.ts');
	});

	test('does not match a path from a different package name', () => {
		const index = buildManifestPathIndex(manifest());
		expect(lookupManifestRepositoryPath(index, { path: 'src/a.ts' })).toBeUndefined();
	});

	test('keeps sourceRoots on the index', () => {
		expect(buildManifestPathIndex(manifest()).sourceRoots).toEqual({
			packages: { web: 'apps/web' },
		});
	});
});

describe('joinManifestSourceRoot', () => {
	test('joins a package root with a package-relative path', () => {
		expect(
			joinManifestSourceRoot(
				{ packages: { web: 'apps/web' } },
				{ path: 'src/a.ts', packageName: 'web' },
			),
		).toBe('apps/web/src/a.ts');
	});

	test('uses the default root when no package mapping exists', () => {
		expect(
			joinManifestSourceRoot({ default: 'apps/api', packages: {} }, { path: 'src/a.ts' }),
		).toBe('apps/api/src/a.ts');
	});

	test('does not double-prefix a path that already includes the root', () => {
		expect(
			joinManifestSourceRoot(
				{ packages: { web: 'apps/web' } },
				{ path: 'apps/web/src/a.ts', packageName: 'web' },
			),
		).toBe('apps/web/src/a.ts');
	});
});
