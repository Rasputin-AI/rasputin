/** Lockstep with SDK `instrumentation-manifest-types.ts`. */
import { z } from 'zod';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '~core/constants';
import {
	dateSchema,
	manifestPathIndexSchema,
	manifestSourceRootsSchema,
	textIdSchema,
} from './schema-primitives';

const instrumentationManifestSourceFileSchema = z.object({
	packageName: z.string().min(1).optional(),
	packageRelativePath: z.string().min(1),
	repositoryPath: z.string().min(1).optional(),
});

export const instrumentationManifestSourcesSchema = z.array(
	instrumentationManifestSourceFileSchema,
);

export const instrumentationManifestVerificationSchema = z.object({
	status: z.enum(['verified', 'partial', 'ambiguous', 'unavailable', 'commit_not_found']),
	verified: z.number().int().nonnegative(),
	unresolved: z.array(
		z.object({
			packageName: z.string().min(1).optional(),
			packageRelativePath: z.string().min(1),
			reason: z.enum([
				'not_found',
				'ambiguous',
				'invalid_mapping',
				'github_unavailable',
				'commit_not_found',
			]),
			candidates: z.array(z.string().min(1)).optional(),
		}),
	),
	packages: z
		.array(
			z.object({
				packageName: z.string().min(1).optional(),
				repositoryRoot: z.string().min(1),
			}),
		)
		.optional(),
});

export const instrumentationManifestContentSchema = z.object({
	schema_version: z.literal(INSTRUMENTATION_MANIFEST_SCHEMA_VERSION),
	sourceRoots: manifestSourceRootsSchema.optional(),
	verification: instrumentationManifestVerificationSchema.optional(),
	sources: instrumentationManifestSourcesSchema,
});

export const instrumentationManifest = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	release: z.string().min(1),
	sources: instrumentationManifestSourcesSchema,
	source_roots: manifestSourceRootsSchema.nullable(),
	path_index: manifestPathIndexSchema,
	schema_version: z.literal(INSTRUMENTATION_MANIFEST_SCHEMA_VERSION),
	verification: instrumentationManifestVerificationSchema.nullable(),
	updated_at: dateSchema,
	created_at: dateSchema,
});

export type InstrumentationManifestContent = z.infer<typeof instrumentationManifestContentSchema>;
export type InstrumentationManifestVerification = z.infer<
	typeof instrumentationManifestVerificationSchema
>;
export type InstrumentationManifest = z.infer<typeof instrumentationManifest>;
