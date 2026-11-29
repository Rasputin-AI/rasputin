import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const accountSchema = z.object({
	id: textIdSchema,
	accountId: textIdSchema,
	providerId: z.string().min(1),
	userId: textIdSchema,
	accessToken: z.string().nullable(),
	refreshToken: z.string().nullable(),
	idToken: z.string().nullable(),
	accessTokenExpiresAt: nullableDateSchema,
	refreshTokenExpiresAt: nullableDateSchema,
	scope: z.string().nullable(),
	password: z.string().nullable(),
	createdAt: dateSchema,
	updatedAt: dateSchema,
});

export type AccountSchema = z.infer<typeof accountSchema>;
