import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const oauthRefreshTokenSchema = z.object({
	id: textIdSchema,
	token: z.string().min(1),
	clientId: textIdSchema,
	sessionId: textIdSchema.nullable(),
	userId: textIdSchema,
	referenceId: z.string().nullable(),
	authorizationCodeId: z.string().nullable(),
	resources: z.array(z.string()).nullable(),
	requestedUserInfoClaims: z.array(z.string()).nullable(),
	expiresAt: dateSchema,
	createdAt: dateSchema,
	revoked: nullableDateSchema,
	rotatedAt: nullableDateSchema,
	rotationReplayResponse: z.string().nullable(),
	rotationReplayExpiresAt: nullableDateSchema,
	authTime: nullableDateSchema,
	confirmation: z.record(z.string(), z.unknown()).nullable(),
	scopes: z.array(z.string()),
});

export type OauthRefreshTokenSchema = z.infer<typeof oauthRefreshTokenSchema>;
