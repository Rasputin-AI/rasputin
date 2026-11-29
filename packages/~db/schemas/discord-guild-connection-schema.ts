import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const discordGuildConnectionSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	guild_id: z.coerce.bigint(),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type DiscordGuildConnectionSchema = z.infer<typeof discordGuildConnectionSchema>;
