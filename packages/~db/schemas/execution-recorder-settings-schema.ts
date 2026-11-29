import { z } from 'zod';

export const executionRecorderSettingsSchema = z.object({
	recorder_enabled: z.boolean().optional(),
	fullCaptureDurationMs: z.number().optional(),
	maxEventsPerExecution: z.number().optional(),
	maxCapturedCallsPerFunction: z.number().optional(),
	maxActiveMemoryBytes: z.number().optional(),
	maxExecutionHoldMs: z.number().optional(),
	maxRetainedErrorRecordings: z.number().optional(),
	maxDepth: z.number().optional(),
	maxObjectKeys: z.number().optional(),
	maxArrayElements: z.number().optional(),
	maxStringLength: z.number().optional(),
	maxSerializedValueBytes: z.number().optional(),
	excludeSources: z.array(z.string().min(1)).optional(),
	redactKeys: z.array(z.string().min(1)).optional(),
});
