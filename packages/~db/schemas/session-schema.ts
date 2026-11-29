import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const sessionSchema = z.object({
	id: textIdSchema,
	expiresAt: dateSchema,
	token: z.string().min(1),
	createdAt: dateSchema,
	updatedAt: dateSchema,
	ipAddress: z.string().nullable(),
	userAgent: z.string().nullable(),
	userId: textIdSchema,
	activeOrganizationId: textIdSchema.nullable(),
});

export type SessionSchema = z.infer<typeof sessionSchema>;
