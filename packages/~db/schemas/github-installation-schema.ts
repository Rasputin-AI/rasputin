import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const githubInstallationSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	installation_id: z.coerce.bigint(),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type GithubInstallationSchema = z.infer<typeof githubInstallationSchema>;
