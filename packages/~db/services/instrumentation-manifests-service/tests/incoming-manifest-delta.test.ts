import { describe, expect, test } from 'bun:test';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import {
	incomingManifestDelta,
	instrumentationManifestFields,
} from '../lib/incoming-manifest-delta';

const source = (
	packageRelativePath: string,
	packageName?: string,
): InstrumentationManifestContent['sources'][number] => ({
	packageRelativePath,
	...(packageName ? { packageName } : {}),
});

const complete = (): Required<InstrumentationManifestContent> => ({
	schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
	sourceRoots: { default: 'apps/server', packages: { 'uprent-server': 'apps/server' } },
	verification: {
		status: 'verified',
		verified: 1,
		unresolved: [],
		packages: [{ packageName: 'uprent-server', repositoryRoot: 'apps/server' }],
	},
	sources: [source('src/a.ts', 'uprent-server')],
});

const manifest = (
	overrides: Partial<InstrumentationManifestContent> = {},
): InstrumentationManifestContent => ({
	...complete(),
	...overrides,
});

describe('incomingManifestDelta', () => {
	test('lists every InstrumentationManifestContent field', () => {
		expect(Object.keys(instrumentationManifestFields).sort()).toEqual(
			Object.keys(complete()).sort(),
		);
	});

	test('treats an identical snapshot as already stored', () => {
		const existing = complete();
		expect(incomingManifestDelta(existing, existing)).toEqual({
			addsEntries: false,
			hasNewSources: false,
		});
	});

	test('treats a subset snapshot as already stored', () => {
		expect(
			incomingManifestDelta(complete(), {
				schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
				sources: [source('src/a.ts', 'uprent-server')],
			}),
		).toEqual({ addsEntries: false, hasNewSources: false });
	});

	test('ignores a different stored verification payload', () => {
		expect(
			incomingManifestDelta(
				complete(),
				manifest({
					verification: { status: 'unavailable', verified: 0, unresolved: [], packages: [] },
				}),
			),
		).toEqual({ addsEntries: false, hasNewSources: false });
	});

	test('a changed sourceRoots mapping must be persisted and re-resolved', () => {
		expect(
			incomingManifestDelta(
				complete(),
				manifest({ sourceRoots: { packages: { 'uprent-server': 'apps/api' } } }),
			),
		).toEqual({ addsEntries: true, hasNewSources: true });
	});

	test('sourceRoots key order is not a change', () => {
		expect(
			incomingManifestDelta(
				manifest({
					sourceRoots: {
						default: 'apps/server',
						packages: { 'uprent-server': 'apps/server', '~core': 'packages/~core' },
					},
				}),
				manifest({
					sourceRoots: {
						packages: { '~core': 'packages/~core', 'uprent-server': 'apps/server' },
						default: 'apps/server',
					},
				}),
			),
		).toEqual({ addsEntries: false, hasNewSources: false });
	});

	test('omitting sourceRoots is not a change', () => {
		const incoming: InstrumentationManifestContent = complete();
		delete incoming.sourceRoots;
		expect(incomingManifestDelta(complete(), incoming)).toEqual({
			addsEntries: false,
			hasNewSources: false,
		});
	});

	test('a lazy-loaded file is a new source', () => {
		expect(
			incomingManifestDelta(
				complete(),
				manifest({
					sources: [source('src/a.ts', 'uprent-server'), source('src/lazy.ts', 'uprent-server')],
				}),
			),
		).toEqual({ addsEntries: true, hasNewSources: true });
	});
});
