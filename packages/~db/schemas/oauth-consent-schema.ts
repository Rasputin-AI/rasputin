import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const oauthConsentSchema = z.object({
	id: textIdSchema,
	clientId: textIdSchema,
	userId: textIdSchema.nullable(),
	referenceId: z.string().nullable(),
	resources: z.array(z.string()).nullable(),
	requestedUserInfoClaims: z.array(z.string()).nullable(),
	scopes: z.array(z.string()),
	createdAt: dateSchema,
	updatedAt: dateSchema,
});

export type OauthConsentSchema = z.infer<typeof oauthConsentSchema>;
