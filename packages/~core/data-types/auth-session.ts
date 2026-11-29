import type { UserSchema } from '~db/schemas';

export type AuthUser = UserSchema;

export type AuthSession = {
	id: string;
	expiresAt: Date;
	token: string;
	createdAt: Date;
	updatedAt: Date;
	userId: string;
	ipAddress: string | null;
	userAgent: string | null;
	activeOrganizationId: string | null;
};
