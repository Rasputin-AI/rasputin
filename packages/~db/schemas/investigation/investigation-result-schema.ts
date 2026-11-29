import { z } from 'zod';

// The agent's result contract is also the persisted initial report.

const investigationResultEvidenceSchema = z.object({
	type: z.enum(['production', 'source', 'sandbox']),
	description: z.string(),
	reference: z.string(),
});

const investigationResultUnresolvedSchema = z.object({
	question: z.string(),
	missing_fact: z.string(),
});

const investigationResultRemediationSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('code_fix'),
		summary: z.string().describe('What to do. A few sentences. Do not recap the patch.'),
	}),
	z.object({
		type: z.enum(['operational', 'external', 'none']),
		summary: z.string().describe('What to do. A few sentences. Do not recap the patch.'),
	}),
]);

export const investigationResultSchema = z.object({
	status: z.enum(['resolved', 'partially_resolved', 'unresolved']),
	patch_summary: z
		.string()
		.trim()
		.min(1)
		.nullable()
		.describe(
			'One short sentence describing the code changes actually made in the final patch. Not a recommendation, diagnosis, or claim of production verification. Null if no code changes were made.',
		),
	diagnosis: z.object({
		summary: z
			.string()
			.describe('What went wrong. A few sentences for an engineer scanning at 2am.'),
		mechanism: z
			.string()
			.describe('Why we think this. The causal chain in a few sentences. Do not recap the patch.'),
		origin: z
			.string()
			.nullable()
			.describe(
				'Git commit SHA (7-40 hex) that introduced the failure, or null if unknown. Never a title, path, or description.',
			),
		evidence: z.array(investigationResultEvidenceSchema),
		unresolved: z.array(investigationResultUnresolvedSchema),
	}),
	remediation: investigationResultRemediationSchema,
});

export const investigationResultJsonSchema = z.toJSONSchema(investigationResultSchema);

export type InvestigationResult = z.infer<typeof investigationResultSchema>;
