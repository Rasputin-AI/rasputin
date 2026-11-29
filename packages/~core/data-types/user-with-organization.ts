import type { OrganizationSchema, UserSchema } from '~db/schemas';

export type UserWithOrganization = UserSchema & {
	organization?: OrganizationSchema;
};
