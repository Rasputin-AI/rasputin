import { describe, expect, test } from 'bun:test';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { mergeInstrumentationManifestContent } from '../lib/merge-instrumentation-manifest-content';

const empty = (): InstrumentationManifestContent => ({
	schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
	sources: [],
});

const source = (
	packageRelativePath: string,
	extras: { packageName?: string; repositoryPath?: string } = {},
): InstrumentationManifestContent['sources'][number] => ({
	packageRelativePath,
	...(extras.packageName ? { packageName: extras.packageName } : {}),
	...(extras.repositoryPath ? { repositoryPath: extras.repositoryPath } : {}),
});

describe('mergeInstrumentationManifestContent', () => {
	test('incoming wins on matching source keys and keeps stored repositoryPath', () => {
		const existing: InstrumentationManifestContent = {
			schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
			sources: [source('src/a.ts', { repositoryPath: 'apps/api/src/a.ts' })],
		};
		const incoming: InstrumentationManifestContent = {
			schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
			sources: [source('src/a.ts'), source('src/b.ts')],
		};

		expect(mergeInstrumentationManifestContent(existing, incoming)).toEqual({
			schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
			sources: [source('src/a.ts', { repositoryPath: 'apps/api/src/a.ts' }), source('src/b.ts')],
		});
	});

	test('keeps stored sourceRoots when the incoming snapshot omits them', () => {
		const existing: InstrumentationManifestContent = {
			...empty(),
			sourceRoots: {
				default: 'apps/api',
				packages: { '@acme/api': 'apps/api' },
			},
			sources: [source('src/a.ts')],
		};
		const incoming: InstrumentationManifestContent = {
			...empty(),
			sources: [source('src/b.ts')],
		};

		expect(mergeInstrumentationManifestContent(existing, incoming)).toMatchObject({
			sourceRoots: existing.sourceRoots,
			sources: [...existing.sources, ...incoming.sources],
		});
	});

	test('replaces the previous payload when schema versions differ', () => {
		const incoming = empty();
		expect(mergeInstrumentationManifestContent(null, incoming)).toEqual({
			schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
			sources: [],
		});
	});
});
