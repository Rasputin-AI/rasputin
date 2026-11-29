import { z } from 'zod';
import { dateSchema, environmentSchema, textIdSchema } from './schema-primitives';

export const errorOriginSchema = z.enum(['server', 'client']);

export const occurrenceSampleReasonSchema = z.enum(['first_n', 'dimension_change', 'regression']);

export const frameResolutionSchema = z.enum(['exact', 'partial', 'none']);

const sourcePositionSchema = z.object({
	packageName: z.string().min(1).optional(),
	packageRelativePath: z.string().min(1),
	repositoryPath: z.string().min(1).optional(),
	line: z.number().int().positive().optional(),
	column: z.number().int().nonnegative().optional(),
});

export const stackFrameSchema = z.object({
	filename: z.string().min(1),
	source: sourcePositionSchema.optional(),
	function: z.string().optional(),
	lineno: z.number().int().optional(),
	colno: z.number().int().optional(),
	in_app: z.boolean(),
});

const occurrenceSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	error_group_id: textIdSchema,
	deploy_id: textIdSchema,
	release: z.string().min(1),
	environment: environmentSchema,
	origin: errorOriginSchema,
	sample_reason: occurrenceSampleReasonSchema,
	message: z.string().min(1),
	stack_frames: z.array(stackFrameSchema),
	request_method: z.string().nullable(),
	request_route: z.string().nullable(),
	request_status: z.number().int().nullable(),
	resolution: frameResolutionSchema.nullable(),
	occurred_at: dateSchema,
	created_at: dateSchema,
});

export type ErrorOrigin = z.infer<typeof errorOriginSchema>;
export type FrameResolution = z.infer<typeof frameResolutionSchema>;
export type OccurrenceSampleReason = z.infer<typeof occurrenceSampleReasonSchema>;
export type StackFrame = z.infer<typeof stackFrameSchema>;
export type OccurrenceSchema = z.infer<typeof occurrenceSchema>;
