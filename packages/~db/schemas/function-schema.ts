import { z } from 'zod';
import { FUNCTION_IDENTITY_VERSION } from '~core/constants';
import { functionMetricsSourceRangeSchema } from './function-metrics-declaration-schema';
import { dateSchema, gitShaSchema, textIdSchema } from './schema-primitives';

const identityKind = z.enum(['stable', 'release_scoped']);
const declarationKind = z.enum(['function', 'arrow', 'method', 'getter', 'setter', 'constructor']);

export const functionSchema = z.object({
	id: z.coerce.bigint(),
	project_id: textIdSchema,
	identity_version: z.literal(FUNCTION_IDENTITY_VERSION),
	release: gitShaSchema,
	source_range: functionMetricsSourceRangeSchema.nullable(),
	implementation_fingerprint: z
		.string()
		.regex(/^fp1_[0-9a-f]{64}$/)
		.nullable(),
	logical_key: z.string().regex(/^[0-9a-f]{64}$/),
	identity_kind: identityKind,
	descriptor: z.record(z.string(), z.unknown()),
	display_name: z.string().nullable(),
	display_path: z.string().nullable(),
	path: z.string().nullable(),
	binding_name: z.string().nullable(),
	declaration_kind: declarationKind.nullable(),
	is_static: z.boolean().nullable(),
	created_at: dateSchema,
});

export type FunctionSchema = z.infer<typeof functionSchema>;
