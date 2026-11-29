import { z } from 'zod';
import { MAX_EXECUTION_RECORDING_KEY_LENGTH } from '~core/constants';
import { dateSchema, environmentSchema, textIdSchema } from './schema-primitives';

const executionRecordingActivationSchema = z.object({
	organization_id: textIdSchema,
	project_id: textIdSchema,
	environment: environmentSchema,
	execution_key: z.string().min(1).max(MAX_EXECUTION_RECORDING_KEY_LENGTH),
	activated_at: dateSchema,
	expires_at: dateSchema,
	duration_ms: z.number().int().positive(),
	created_at: dateSchema,
});

export type ExecutionRecordingActivationSchema = z.infer<typeof executionRecordingActivationSchema>;
