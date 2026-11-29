import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const jwksSchema = z.object({
	id: textIdSchema,
	publicKey: z.string().min(1),
	privateKey: z.string().min(1),
	createdAt: dateSchema,
	expiresAt: nullableDateSchema,
	alg: z.string().nullable(),
	crv: z.string().nullable(),
});

export type JwksSchema = z.infer<typeof jwksSchema>;
