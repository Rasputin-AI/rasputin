import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import {
	instrumentationManifestSourcesSchema,
	instrumentationManifestVerificationSchema,
} from '../../../schemas/instrumentation-manifest-schema';
import { manifestSourceRootsSchema } from '../../../schemas/schema-primitives';

export const instrumentationManifestFromStored = (row: {
	sources: unknown;
	source_roots: unknown;
	schema_version: number;
	verification: unknown;
}): InstrumentationManifestContent | null => {
	if (row.schema_version !== INSTRUMENTATION_MANIFEST_SCHEMA_VERSION) return null;

	const sources = instrumentationManifestSourcesSchema.safeParse(row.sources);
	if (!sources.success) return null;

	const sourceRoots = manifestSourceRootsSchema.safeParse(row.source_roots);
	const verification = instrumentationManifestVerificationSchema.safeParse(row.verification);

	return {
		schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
		sources: sources.data,
		...(sourceRoots.success ? { sourceRoots: sourceRoots.data } : {}),
		...(verification.success ? { verification: verification.data } : {}),
	};
};
