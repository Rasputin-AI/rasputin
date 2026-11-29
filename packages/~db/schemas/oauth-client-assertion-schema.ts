import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const oauthClientAssertionSchema = z.object({
	id: textIdSchema,
	expiresAt: dateSchema,
});

export type OauthClientAssertionSchema = z.infer<typeof oauthClientAssertionSchema>;
