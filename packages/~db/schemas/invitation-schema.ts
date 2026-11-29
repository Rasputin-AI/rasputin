import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

export const invitationSchema = z.object({
	id: textIdSchema,
	organizationId: textIdSchema,
	email: z.email(),
	role: z.string().nullable(),
	status: z.enum(['pending', 'accepted', 'rejected', 'canceled']),
	expiresAt: dateSchema,
	createdAt: dateSchema,
	inviterId: textIdSchema,
});

export type InvitationSchema = z.infer<typeof invitationSchema>;
