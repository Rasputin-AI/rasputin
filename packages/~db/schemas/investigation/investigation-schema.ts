import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from '../schema-primitives';
import {
	investigationConfidenceSchema,
	investigationStatusSchema,
	investigationTriggerSchema,
	remediationTypeSchema,
} from './investigation-enums';

const investigationSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	conversation_id: textIdSchema.nullable(),
	error_group_id: textIdSchema,
	previous_investigation_id: textIdSchema.nullable(),
	trigger_reason: investigationTriggerSchema,
	status: investigationStatusSchema,
	confidence: investigationConfidenceSchema.nullable(),
	summary: z.string().nullable(),
	deploy_id: textIdSchema,
	agent_version: z.string().min(1),
	notified_at: nullableDateSchema,
	remediation_type: remediationTypeSchema.nullable(),
	fix_pr_number: z.number().int().positive().nullable(),
	fix_pr_revision_id: textIdSchema.nullable(),
	started_at: nullableDateSchema,
	claim_generation: z.number().int().nonnegative(),
	retry_count: z.number().int().nonnegative(),
	created_at: dateSchema,
	completed_at: nullableDateSchema,
});

export type InvestigationSchema = z.infer<typeof investigationSchema>;
