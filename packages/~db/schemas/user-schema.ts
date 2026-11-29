import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const userSchema = z.object({
	id: textIdSchema,
	email: z.email(),
	emailVerified: z.boolean(),
	image: z.string().nullable(),
	name: z.string(),
	createdAt: dateSchema,
	updatedAt: dateSchema,
	lastActiveOrganizationId: textIdSchema.nullable(),
	stripeCustomerId: z.string().nullable(),
});

export type UserSchema = z.infer<typeof userSchema>;
