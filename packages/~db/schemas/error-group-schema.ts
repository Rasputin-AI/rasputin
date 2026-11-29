import { z } from 'zod';
import {
	dateSchema,
	nullableDateSchema,
	resolvedViaSchema,
	textIdSchema,
} from './schema-primitives';

export const errorGroupClassificationSchema = z.enum(['valid', 'noise']);
export const errorGroupSeveritySchema = z.enum(['critical', 'normal', 'low']);
export const pendingResolutionTypeSchema = z.enum(['commit', 'next_deploy']);

export const resolutionStateSchema = z.enum(['open', 'ignored', 'resolved']);

const errorGroupSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	fingerprint: z.string().min(1),
	classification: errorGroupClassificationSchema.nullable(),
	severity: errorGroupSeveritySchema.nullable(),
	headline: z.string().nullable(),
	triaged_at: nullableDateSchema,
	message: z.string().min(1),
	error_type: z.string().min(1),
	error_code: z.string().nullable(),
	culprit: z.string().nullable(),
	regressed_at: nullableDateSchema,
	regressed_in_deploy_id: textIdSchema.nullable(),
	regression_armed_at: nullableDateSchema,
	resolution_state: resolutionStateSchema,
	resolved_by_investigation_id: textIdSchema.nullable(),
	resolved_in_deploy_id: textIdSchema.nullable(),
	resolved_via: resolvedViaSchema.nullable(),
	resolved_at: nullableDateSchema,
	pending_resolution_type: pendingResolutionTypeSchema.nullable(),
	pending_resolution_commit_sha: z.string().nullable(),
	pending_resolution_requested_at: nullableDateSchema,
	first_seen_at: dateSchema,
	last_seen_at: dateSchema,
	first_deploy_id: textIdSchema,
	occurrence_count: z.coerce.bigint(),
	daily_counts: z.record(z.string(), z.number().int().nonnegative()),
	counts_by_release: z.record(z.string(), z.number().int().nonnegative()),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type ErrorGroupClassification = z.infer<typeof errorGroupClassificationSchema>;
export type ErrorGroupSeverity = z.infer<typeof errorGroupSeveritySchema>;
export type PendingResolutionType = z.infer<typeof pendingResolutionTypeSchema>;
export type ErrorGroupSchema = z.infer<typeof errorGroupSchema>;
export type ResolutionState = z.infer<typeof resolutionStateSchema>;
