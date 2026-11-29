import { describe, expect, test } from 'bun:test';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '../../constants/instrumentation-manifest-schema-version';
import type { InstrumentationManifestContent } from '../../data-types';
import {
	fingerprintInstrumentationManifestUpload,
	instrumentationManifestUploadFingerprintFields,
} from './fingerprint-instrumentation-manifest-upload';

const sourceEntry = (
	packageRelativePath: string,
	packageName?: string,
): InstrumentationManifestContent['sources'][number] => ({
	packageRelativePath,
	...(packageName ? { packageName } : {}),
	repositoryPath: 'ignored/repo.ts',
});

const manifest = (
	overrides: Partial<InstrumentationManifestContent> = {},
): InstrumentationManifestContent => ({
	schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
	sourceRoots: {
		default: 'apps/api',
		packages: { '@acme/web': 'apps/web', '@acme/api': 'apps/api' },
	},
	sources: [sourceEntry('src/b.ts', '@acme/api'), sourceEntry('src/a.ts', '@acme/api')],
	...overrides,
});

describe('fingerprintInstrumentationManifestUpload', () => {
	test('covers every client-controlled manifest field except verification', () => {
		expect(instrumentationManifestUploadFingerprintFields).toEqual({
			schema_version: true,
			sourceRoots: true,
			sources: true,
		});
	});

	test('is stable across object key order and source array order', () => {
		const reversed: InstrumentationManifestContent = {
			sources: [sourceEntry('src/a.ts', '@acme/api'), sourceEntry('src/b.ts', '@acme/api')],
			sourceRoots: {
				packages: { '@acme/api': 'apps/api', '@acme/web': 'apps/web' },
				default: 'apps/api',
			},
			schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
		};
		expect(fingerprintInstrumentationManifestUpload(reversed)).toBe(
			fingerprintInstrumentationManifestUpload(manifest()),
		);
	});

	test('changes when sourceRoots change and ignores repositoryPath and verification', () => {
		const base = fingerprintInstrumentationManifestUpload(manifest());
		expect(
			fingerprintInstrumentationManifestUpload(
				manifest({
					sourceRoots: { packages: { '@acme/api': 'apps/server' } },
				}),
			),
		).not.toBe(base);
		expect(
			fingerprintInstrumentationManifestUpload(
				manifest({
					verification: { status: 'verified', verified: 2, unresolved: [] },
					sources: [
						{
							...sourceEntry('src/b.ts', '@acme/api'),
							repositoryPath: 'other.ts',
						},
						sourceEntry('src/a.ts', '@acme/api'),
					],
				}),
			),
		).toBe(base);
	});

	test('pins the empty-manifest contract used by the SDK', () => {
		expect(
			fingerprintInstrumentationManifestUpload({
				schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
				sourceRoots: {
					default: 'apps/api',
					packages: { '@acme/web': 'apps/web', '@acme/api': 'apps/api' },
				},
				sources: [],
			}),
		).toBe('c2fe18d87cf7a163ac1f64abc82c642b125d5976749172f072b33f2dff633312');
	});
});
