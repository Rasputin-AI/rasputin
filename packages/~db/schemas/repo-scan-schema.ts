import { z } from 'zod';
import { dateSchema, gitShaSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const countSchema = z.number().int().nonnegative();

const evidenceSchema = z.object({
	file: z.string().min(1),
	line: z.number().int().positive().optional(),
});

/** `detected` is read by the scan tool. `inferred` is a model's judgment from reading the repo. */
const factSchema = <T extends z.ZodType>(value: T) =>
	z.object({
		value,
		source: z.enum(['detected', 'inferred']),
		evidence: z.array(evidenceSchema).min(1),
	});

const versionedNameSchema = z.object({
	name: z.string().min(1),
	version: z.string().min(1).nullable(),
});

const repoScanVerdictSchema = z.enum(['supported', 'not_supported', 'unclear']);

const repoScanFindingSchema = z.object({
	severity: z.enum(['blocker', 'caveat']),
	message: z.string().min(1),
});

/** A `null` fact means the scan could not determine it. */
const repoScanAppSchema = z.object({
	name: z.string().min(1),
	path: z.string().min(1),
	verdict: repoScanVerdictSchema,
	findings: z.array(repoScanFindingSchema),
	runtime: factSchema(versionedNameSchema).nullable(),
	frameworks: z.array(factSchema(versionedNameSchema)),
	startCommand: factSchema(z.string().min(1)).nullable(),
	build: factSchema(
		z.object({
			tool: z.string().min(1),
			output: z.enum(['source', 'unbundled', 'bundled']),
		}),
	).nullable(),
	deployment: factSchema(z.enum(['long_running', 'serverless'])).nullable(),
	observability: z.array(factSchema(z.string().min(1))),
	sourceRoots: z.array(z.string().min(1)),
	/** Written for a coding agent. They end up in the setup prompt for this app. */
	agentNotes: z.array(z.string().min(1)).default([]),
	setup: z
		.object({
			integration: z.enum(['node', 'elysia', 'express', 'fastify', 'hono', 'koa', 'sveltekit']),
			method: z.enum([
				'bun_preload',
				'node_preload',
				'compiled_output',
				'vite_plugin',
				'bundler_plugin',
				'esbuild_plugin',
			]),
		})
		.nullable(),
	functions: z
		.object({
			total: countSchema,
			instrumentable: countSchema,
			skippedByReason: z.record(z.string(), countSchema),
		})
		.nullable(),
});

export const repoScanReportSchema = z.object({
	version: z.literal(1),
	monorepo: z.boolean(),
	packageManager: factSchema(z.enum(['bun', 'npm', 'pnpm', 'yarn'])).nullable(),
	apps: z.array(repoScanAppSchema),
});

export const repoScanSlugSchema = z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);

const repoScanSchema = z.object({
	id: textIdSchema,
	/** Public page path segment: the organization's website domain, such as `trigger.dev`. */
	slug: repoScanSlugSchema,
	name: z.string().min(1),
	/** Optional image shown beside the name. Set by hand, and kept when the repository is rescanned. */
	logo_url: z.string().nullable(),
	/** GitHub `owner/repo`. */
	repository: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
	commit_sha: gitShaSchema,
	sdk_version: z.string().min(1),
	report: repoScanReportSchema,
	scanned_at: dateSchema,
	published_at: nullableDateSchema,
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type RepoScanVerdict = z.infer<typeof repoScanVerdictSchema>;
export type RepoScanReport = z.infer<typeof repoScanReportSchema>;
export type RepoScanSchema = z.infer<typeof repoScanSchema>;
