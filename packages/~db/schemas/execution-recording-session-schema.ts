import { z } from 'zod';
import { MAX_EXECUTION_RECORDING_COUNT, MAX_EXECUTION_RECORDING_KEY_LENGTH } from '~core/constants';
import { executionRecorderSettingsSchema } from './execution-recorder-settings-schema';
import {
	dateSchema,
	environmentSchema,
	nullableDateSchema,
	textIdSchema,
} from './schema-primitives';

const executionRecordingSettingsOverridesSchema = executionRecorderSettingsSchema.nullable();

const executionRecordingSessionSchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	organization_id: textIdSchema,
	environment: environmentSchema,
	execution_key: z.string().min(1).max(MAX_EXECUTION_RECORDING_KEY_LENGTH),
	requested_count: z.number().int().min(1).max(MAX_EXECUTION_RECORDING_COUNT),
	expires_at: dateSchema,
	status: z.enum(['active', 'cancelled', 'expired', 'complete']),
	settings_overrides: executionRecordingSettingsOverridesSchema,
	created_by: textIdSchema.nullable(),
	created_at: dateSchema,
	cancelled_at: nullableDateSchema,
});

export type ExecutionRecordingSessionSchema = z.infer<typeof executionRecordingSessionSchema>;
