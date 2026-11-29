import { z } from 'zod';
import { MAX_EXECUTION_RECORDING_KEY_LENGTH } from '~core/constants';
import { runtimeExecutionStateSchema } from './occurrence-runtime-state-schema';
import {
	dateSchema,
	environmentSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from './schema-primitives';

const executionRecordingSchema = z.object({
	id: textIdSchema,
	session_id: textIdSchema,
	project_id: textIdSchema,
	organization_id: textIdSchema,
	environment: environmentSchema,
	execution_key: z.string().min(1).max(MAX_EXECUTION_RECORDING_KEY_LENGTH),
	execution_id: z.string().min(1),
	kind: runtimeExecutionKindSchema,
	request_method: z.string().nullable(),
	request_status: z.number().int().nonnegative().nullable(),
	duration_ms: z.number().nonnegative().nullable(),
	outcome: z.enum(['success', 'error']),
	occurrence_id: textIdSchema.nullable(),
	release: z.string().min(1),
	capture_completeness: z.enum(['complete', 'partial', 'unavailable']),
	capture_reason: z.string().nullable(),
	function_values: z.enum(['full', 'selective', 'none']),
	state: runtimeExecutionStateSchema,
	state_bytes: z.number().int().nonnegative(),
	created_at: dateSchema,
});

export type ExecutionRecordingSchema = z.infer<typeof executionRecordingSchema>;
