import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const slackInstallationSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	team_id: z.string().min(1),
	team_name: z.string().min(1),
	bot_user_id: z.string().min(1),
	encrypted_bot_token: z.string().min(1),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type SlackInstallationSchema = z.infer<typeof slackInstallationSchema>;
