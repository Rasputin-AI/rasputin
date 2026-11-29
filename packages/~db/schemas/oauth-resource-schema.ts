import { z } from 'zod';
import { nullableDateSchema, textIdSchema } from './schema-primitives';

const oauthResourceSchema = z.object({
	id: textIdSchema,
	identifier: z.string().min(1),
	name: z.string().min(1),
	accessTokenTtl: z.number().int().nullable(),
	refreshTokenTtl: z.number().int().nullable(),
	signingAlgorithm: z.string().nullable(),
	signingKeyId: z.string().nullable(),
	allowedScopes: z.array(z.string()).nullable(),
	customClaims: z.record(z.string(), z.unknown()).nullable(),
	dpopBoundAccessTokensRequired: z.boolean().nullable(),
	disabled: z.boolean().nullable(),
	createdAt: nullableDateSchema,
	updatedAt: nullableDateSchema,
	policyVersion: z.number().int().nullable(),
	metadata: z.record(z.string(), z.unknown()).nullable(),
});

export type OauthResourceSchema = z.infer<typeof oauthResourceSchema>;
