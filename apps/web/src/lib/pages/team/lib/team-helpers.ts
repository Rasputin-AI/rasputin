import type { InvitationSchema } from '~db/schemas';

export const canManageTeam = (role: string): boolean => role === 'owner' || role === 'admin';

export const isPendingInvitation = (invitation: InvitationSchema): boolean => {
	return invitation.status === 'pending' && invitation.expiresAt.getTime() > Date.now();
};
