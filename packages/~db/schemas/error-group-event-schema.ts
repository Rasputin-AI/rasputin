import { z } from 'zod';
import { errorGroupClassificationSchema, errorGroupSeveritySchema } from './error-group-schema';
import { dateSchema, resolvedViaSchema, textIdSchema } from './schema-primitives';

const errorGroupEventBaseSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	error_group_id: textIdSchema,
	created_at: dateSchema,
});

const errorGroupResolutionSnapshotSchema = z.object({
	via: resolvedViaSchema,
	deploy_id: textIdSchema.nullable(),
	occurrence_count: z.number().int().nonnegative(),
});

const triagedErrorGroupEventSchema = errorGroupEventBaseSchema.extend({
	type: z.literal('triaged'),
	investigation_id: z.null(),
	payload: z.object({
		classification: errorGroupClassificationSchema,
		severity: errorGroupSeveritySchema,
		headline: z.string().nullable(),
	}),
});

const resolvedErrorGroupEventSchema = errorGroupEventBaseSchema.extend({
	type: z.literal('resolved'),
	investigation_id: textIdSchema.nullable(),
	payload: errorGroupResolutionSnapshotSchema,
});

const reopenedErrorGroupEventSchema = errorGroupEventBaseSchema.extend({
	type: z.literal('reopened'),
	investigation_id: textIdSchema.nullable(),
	payload: z.object({
		deploy_id: textIdSchema.nullable(),
		occurrence_count: z.number().int().nonnegative(),
	}),
});

const fixDeployedErrorGroupEventSchema = errorGroupEventBaseSchema.extend({
	type: z.literal('fix_deployed'),
	investigation_id: textIdSchema.nullable(),
	payload: z.object({
		via: resolvedViaSchema.nullable(),
		deploy_id: textIdSchema,
		still_occurring: z.boolean().nullable(),
	}),
});

export const errorGroupEventSchema = z.discriminatedUnion('type', [
	fixDeployedErrorGroupEventSchema,
	triagedErrorGroupEventSchema,
	resolvedErrorGroupEventSchema,
	reopenedErrorGroupEventSchema,
]);

export type ErrorGroupEventSchema = z.infer<typeof errorGroupEventSchema>;
export type ErrorGroupEventType = ErrorGroupEventSchema['type'];
