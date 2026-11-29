import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationToolkitConnectionSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	toolkit_slug: z.string().min(1),
	composio_connected_account_id: z.string().min(1),
	display_name: z.string().min(1),
	connected_by_user_id: textIdSchema.nullable(),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type OrganizationToolkitConnectionSchema = z.infer<
	typeof organizationToolkitConnectionSchema
>;
