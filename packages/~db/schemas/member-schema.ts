import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const memberSchema = z.object({
	id: textIdSchema,
	organizationId: textIdSchema,
	userId: textIdSchema,
	role: z.string().min(1),
	createdAt: dateSchema,
});

export type MemberSchema = z.infer<typeof memberSchema>;
