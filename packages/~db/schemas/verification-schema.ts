import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const verificationSchema = z.object({
	id: textIdSchema,
	identifier: z.string().min(1),
	value: z.string().min(1),
	expiresAt: dateSchema,
	createdAt: dateSchema,
	updatedAt: dateSchema,
});

export type VerificationSchema = z.infer<typeof verificationSchema>;
