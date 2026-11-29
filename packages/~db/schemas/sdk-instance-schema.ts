import { z } from 'zod';
import { executionRecorderSettingsSchema } from './execution-recorder-settings-schema';
import { dateSchema, environmentSchema, textIdSchema } from './schema-primitives';

const sdkInstanceSchema = z.object({
	project_id: textIdSchema,
	instance_id: textIdSchema,
	organization_id: textIdSchema,
	environment: environmentSchema,
	sdk_name: z.string().min(1),
	sdk_version: z.string().min(1),
	release: z.string().min(1),
	pid: z.number().int().nullable(),
	started_at: dateSchema,
	last_seen_at: dateSchema,
	reported_mode: z.enum(['full', 'adaptive']),
	reported_settings: executionRecorderSettingsSchema,
	capabilities: z.array(z.string().min(1)).default([]),
});

export type SdkInstanceSchema = z.infer<typeof sdkInstanceSchema>;
