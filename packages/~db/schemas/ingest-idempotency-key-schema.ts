import { z } from 'zod';
import { dateSchema } from './schema-primitives';

const ingestIdempotencyKeySchema = z.object({
	key: z.string().min(1),
	created_at: dateSchema,
});

export type IngestIdempotencyKeySchema = z.infer<typeof ingestIdempotencyKeySchema>;
