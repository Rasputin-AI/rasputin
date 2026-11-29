/**
 * Upload fingerprints must match `@rasputin-ai/core`
 * `fingerprintInstrumentationManifestUpload`. v is the fingerprint algorithm,
 * not the manifest schema. repositoryPath and verification are server-written.
 */
import { sha256Hex } from '~utils/crypto';
import { INSTRUMENTATION_MANIFEST_UPLOAD_FINGERPRINT_VERSION } from '../../constants/instrumentation-manifest-upload';
import type { InstrumentationManifestContent } from '../../data-types';
import { canonicalJson } from '../function-metrics/function-metrics-canonical-json';
import { instrumentationManifestSourceKey } from './instrumentation-manifest-source-key';

type HashedSource = InstrumentationManifestContent['sources'][number];

const hashCache = new WeakMap<object, string>();

export const instrumentationManifestUploadFingerprintFields = {
	schema_version: true,
	sourceRoots: true,
	sources: true,
} satisfies Record<keyof Omit<InstrumentationManifestContent, 'verification'>, true>;

const hashableSource = (source: HashedSource) => {
	const { repositoryPath: _repositoryPath, ...rest } = source;
	return rest;
};

const compareCanonical = (left: unknown, right: unknown): number => {
	return canonicalJson(left).localeCompare(canonicalJson(right));
};

export const isInstrumentationManifestUploadFingerprint = (value: string): boolean => {
	return /^[0-9a-f]{64}$/.test(value);
};

export const fingerprintInstrumentationManifestUpload = (
	manifest: InstrumentationManifestContent,
): string => {
	const cached = hashCache.get(manifest);
	if (cached) return cached;

	const sources = manifest.sources.map(hashableSource).sort((left, right) => {
		const leftKey = instrumentationManifestSourceKey(left);
		const rightKey = instrumentationManifestSourceKey(right);
		if (leftKey !== rightKey) return leftKey < rightKey ? -1 : 1;
		return compareCanonical(left, right);
	});

	const hash = sha256Hex(
		canonicalJson({
			v: INSTRUMENTATION_MANIFEST_UPLOAD_FINGERPRINT_VERSION,
			schema_version: manifest.schema_version,
			sourceRoots: manifest.sourceRoots ?? null,
			sources,
		}),
	);

	hashCache.set(manifest, hash);

	return hash;
};
