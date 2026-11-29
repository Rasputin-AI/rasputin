import { authClient } from '$lib/shared/auth';
import type { InvitationSchema } from '~db/schemas';
import type { TeamMember } from './team-types';

const toTeamMember = (member: {
	id: string;
	userId: string;
	role: string;
	user: {
		name: string;
		email: string;
		image?: string | null;
	};
}): TeamMember => ({
	id: member.id,
	userId: member.userId,
	name: member.user.name,
	email: member.user.email,
	image: member.user.image ?? null,
	role: member.role,
});

export const fetchTeamMembers = async (organizationId: string): Promise<TeamMember[]> => {
	const { data, error } = await authClient.organization.listMembers({
		query: {
			organizationId,
			sortBy: 'createdAt',
			sortDirection: 'desc',
		},
	});

	if (error) {
		throw new Error(error.message ?? 'Failed to fetch members');
	}

	return (data?.members ?? [])
		.map((member) =>
			toTeamMember({
				id: member.id,
				userId: member.userId,
				role: member.role,
				user: {
					name: member.user.name,
					email: member.user.email,
					image: member.user.image,
				},
			}),
		)
		.sort((a, b) => a.name.localeCompare(b.name));
};

export const fetchTeamInvitations = async (organizationId: string): Promise<InvitationSchema[]> => {
	const { data, error } = await authClient.organization.listInvitations({
		query: { organizationId },
	});

	if (error) {
		throw new Error(error.message ?? 'Failed to fetch invitations');
	}

	return (data ?? []).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
};

export const inviteTeamMember = async (
	organizationId: string,
	email: string,
): Promise<InvitationSchema> => {
	const { data, error } = await authClient.organization.inviteMember({
		email: email.trim().toLowerCase(),
		role: 'member',
		organizationId,
	});

	if (error) {
		throw new Error(error.message ?? 'Failed to send invitation');
	}

	return data;
};

export const cancelTeamInvitation = async (invitationId: string): Promise<void> => {
	const { error } = await authClient.organization.cancelInvitation({ invitationId });

	if (error) {
		throw new Error(error.message ?? 'Failed to revoke invitation');
	}
};
