import { z } from 'zod';

export const publicOAuthClientSchema = z.object({
	client_id: z.string(),
	client_name: z.string().optional(),
	logo_uri: z.string().optional(),
});

export type PublicOAuthClient = z.infer<typeof publicOAuthClientSchema>;
