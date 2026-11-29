import { z } from 'zod';

export const textIdSchema = z.string().min(1);
export const dateSchema = z.coerce.date();
export const nullableDateSchema = z.coerce.date().nullable();

export const environmentSchema = z.enum(['local', 'staging', 'production']);

export const resolvedViaSchema = z.enum([
	'ancestry',
	'marker',
	'pr_ref',
	'silence',
	'stale',
	'manual',
]);

export const runtimeExecutionKindSchema = z.enum([
	'http',
	'serverless',
	'job',
	'scheduled',
	'custom',
	'interaction',
	'detached',
]);

export const nonnegativeInt = z.coerce.bigint().refine((value) => value >= 0n);

export const gitShaSchema = z.string().regex(/^[0-9a-f]{7,40}$/);

export const deployResolvedViaSchema = resolvedViaSchema.exclude(['manual', 'stale']);
export const fixResolvedViaSchema = resolvedViaSchema.exclude(['manual']);

export const manifestSourceRootsSchema = z.object({
	default: z.string().min(1).optional(),
	packages: z.record(z.string(), z.string().min(1)),
});

export const manifestPathIndexSchema = z.object({
	sourceRoots: manifestSourceRootsSchema.optional(),
	paths: z.record(z.string(), z.record(z.string(), z.string().min(1))),
});

export type Environment = z.infer<typeof environmentSchema>;
export type ResolvedVia = z.infer<typeof resolvedViaSchema>;
export type DeployResolvedVia = z.infer<typeof deployResolvedViaSchema>;
export type FixResolvedVia = z.infer<typeof fixResolvedViaSchema>;
export type RuntimeExecutionKind = z.infer<typeof runtimeExecutionKindSchema>;
