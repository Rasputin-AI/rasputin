import { z } from 'zod';
import {
	FUNCTION_IDENTITY_VERSION,
	FUNCTION_METRICS_MAX_BINDING_LENGTH,
	FUNCTION_METRICS_MAX_PACKAGE_NAME_LENGTH,
	FUNCTION_METRICS_MAX_PATH_LENGTH,
	FUNCTION_METRICS_MAX_RUNTIME_ID_LENGTH,
	FUNCTION_METRICS_MAX_SCOPES,
	FUNCTION_METRICS_MAX_SOURCE_POSITION,
} from '~core/constants';

const runtimeId = z
	.string()
	.max(FUNCTION_METRICS_MAX_RUNTIME_ID_LENGTH)
	.regex(/^[A-Za-z0-9._:-]+$/);

const bindingName = z.string().min(1).max(FUNCTION_METRICS_MAX_BINDING_LENGTH);
const sourcePosition = z.number().int().min(1).max(FUNCTION_METRICS_MAX_SOURCE_POSITION);

export const functionIdentityScopeSchema = z.strictObject({
	kind: z.enum(['namespace', 'function', 'class', 'object', 'property']),
	name: bindingName,
});

export const stableFunctionIdentityDescriptorSchema = z.strictObject({
	identity_version: z.literal(FUNCTION_IDENTITY_VERSION),
	identity_kind: z.literal('stable'),
	source_basis: z.enum(['repository', 'package']),
	package_name: z.string().max(FUNCTION_METRICS_MAX_PACKAGE_NAME_LENGTH).nullable(),
	path: z.string().min(1).max(FUNCTION_METRICS_MAX_PATH_LENGTH),
	scopes: z.array(functionIdentityScopeSchema).max(FUNCTION_METRICS_MAX_SCOPES),
	declaration_kind: z.enum(['function', 'arrow', 'method', 'getter', 'setter', 'constructor']),
	binding_name: bindingName,
	is_static: z.boolean(),
});

export const releaseScopedFunctionIdentityDescriptorSchema = z.strictObject({
	identity_version: z.literal(FUNCTION_IDENTITY_VERSION),
	identity_kind: z.literal('release_scoped'),
	declaration_id: runtimeId,
});

export const functionIdentityDescriptorSchema = z.discriminatedUnion('identity_kind', [
	stableFunctionIdentityDescriptorSchema,
	releaseScopedFunctionIdentityDescriptorSchema,
]);

export const functionMetricsSourceRangeSchema = z.strictObject({
	start_line: sourcePosition,
	start_column: sourcePosition,
	end_line: sourcePosition,
	end_column: sourcePosition,
});

export const functionMetricsDeclarationSchema = z.strictObject({
	runtime_id: runtimeId,
	logical_key: z.string().regex(/^[0-9a-f]{64}$/),
	identity_kind: z.enum(['stable', 'release_scoped']),
	descriptor: functionIdentityDescriptorSchema,
	source_range: functionMetricsSourceRangeSchema.nullable(),
	implementation_fingerprint: z
		.string()
		.regex(/^fp1_[0-9a-f]{64}$/)
		.nullable(),
});

export type FunctionIdentityScope = z.infer<typeof functionIdentityScopeSchema>;
export type StableFunctionIdentityDescriptor = z.infer<
	typeof stableFunctionIdentityDescriptorSchema
>;
export type ReleaseScopedFunctionIdentityDescriptor = z.infer<
	typeof releaseScopedFunctionIdentityDescriptorSchema
>;
export type FunctionIdentityDescriptor = z.infer<typeof functionIdentityDescriptorSchema>;
export type FunctionMetricsSourceRange = z.infer<typeof functionMetricsSourceRangeSchema>;
export type FunctionMetricsDeclaration = z.infer<typeof functionMetricsDeclarationSchema>;
