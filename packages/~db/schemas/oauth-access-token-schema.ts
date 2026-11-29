import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const oauthAccessTokenSchema = z.object({
	id: textIdSchema,
	token: z.string().min(1),
	clientId: textIdSchema,
	sessionId: textIdSchema.nullable(),
	userId: textIdSchema.nullable(),
	referenceId: z.string().nullable(),
	authorizationCodeId: z.string().nullable(),
	resources: z.array(z.string()).nullable(),
	requestedUserInfoClaims: z.array(z.string()).nullable(),
	refreshId: textIdSchema.nullable(),
	expiresAt: dateSchema,
	createdAt: dateSchema,
	revoked: nullableDateSchema,
	confirmation: z.record(z.string(), z.unknown()).nullable(),
	scopes: z.array(z.string()),
});

export type OauthAccessTokenSchema = z.infer<typeof oauthAccessTokenSchema>;
