import { z } from 'zod';
import {
	dateSchema,
	environmentSchema,
	nullableDateSchema,
	textIdSchema,
} from './schema-primitives';

const deploySchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	release: z.string().min(1),
	environment: environmentSchema,
	first_seen_at: dateSchema,
	created_at: dateSchema,
	notified_at: nullableDateSchema,
});

export type DeploySchema = z.infer<typeof deploySchema>;
