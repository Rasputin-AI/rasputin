import { z } from 'zod';
import { MAX_EXECUTION_RECORDING_KEY_LENGTH } from '~core/constants';
import {
	environmentSchema,
	nullableDateSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from './schema-primitives';

const executionTypeSchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	environment: environmentSchema,
	execution_key: z.string().min(1).max(MAX_EXECUTION_RECORDING_KEY_LENGTH),
	organization_id: textIdSchema,
	kind: runtimeExecutionKindSchema,
	http_method: z.string().nullable(),
	route: z.string().nullable(),
	name: z.string().nullable(),
	first_seen_at: nullableDateSchema,
	last_seen_at: nullableDateSchema,
});

export type ExecutionTypeSchema = z.infer<typeof executionTypeSchema>;
