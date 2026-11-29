import { z } from 'zod';
import { nullableDateSchema, textIdSchema } from './schema-primitives';

const oauthClientResourceSchema = z.object({
	id: textIdSchema,
	clientId: textIdSchema,
	resourceId: z.string().min(1),
	metadata: z.record(z.string(), z.unknown()).nullable(),
	createdAt: nullableDateSchema,
});

export type OauthClientResourceSchema = z.infer<typeof oauthClientResourceSchema>;
