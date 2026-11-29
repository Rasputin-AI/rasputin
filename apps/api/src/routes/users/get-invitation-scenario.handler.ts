import { Elysia, t } from 'elysia';
import { sql } from 'kysely';
import { auth } from '@/auth';
import { authPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const reqDTO = t.Object({
	id: t.String(),
});

const inviteDetailsDTO = t.Object({
	id: t.String(),
	email: t.String(),
	role: t.Union([t.String(), t.Null()]),
	organizationName: t.String(),
	organizationSlug: t.String(),
	expiresAt: t.String(),
});

const resDTO = t.Object({
	scenario: t.Union([
		t.Object({ type: t.Literal('invalid') }),
		t.Object({ type: t.Literal('expired') }),
		t.Object({ type: t.Literal('already_accepted') }),
		t.Object({ type: t.Literal('cancelled') }),
		t.Object({
			type: t.Literal('wrong_account'),
			loggedInEmail: t.String(),
			inviteEmail: t.String(),
			invitation: inviteDetailsDTO,
		}),
		t.Object({
			type: t.Literal('needs_login'),
			accountExists: t.Boolean(),
			invitation: inviteDetailsDTO,
		}),
		t.Object({
			type: t.Literal('already_member'),
			organizationSlug: t.String(),
		}),
	]),
});

const toInviteDetails = (
	invitation: {
		id: string;
		email: string;
		role: string | null;
		expiresAt: Date;
	},
	organization: { name: string; slug: string },
) => ({
	id: invitation.id,
	email: invitation.email,
	role: invitation.role,
	organizationName: organization.name,
	organizationSlug: organization.slug,
	expiresAt: invitation.expiresAt.toISOString(),
});

const { plugin } = authPlugin;
export const getInvitationScenarioHandler = new Elysia().use(plugin).get(
	'/invitations',
	async ({ res, query, user, request }) => {
		const invitation = await db
			.selectFrom(TABLES.Invitation)
			.where('id', '=', query.id)
			.selectAll()
			.executeTakeFirst();

		if (!invitation) {
			return res.ok({ scenario: { type: 'invalid' as const } });
		}

		if (invitation.expiresAt < new Date()) {
			return res.ok({ scenario: { type: 'expired' as const } });
		}

		const organization = await db
			.selectFrom(TABLES.Organization)
			.where('id', '=', invitation.organizationId)
			.select(['name', 'slug'])
			.executeTakeFirstOrThrow();

		const inviteDetails = toInviteDetails(invitation, organization);
		const alreadyMember = {
			type: 'already_member' as const,
			organizationSlug: organization.slug,
		};

		if (!user) {
			if (invitation.status === 'accepted') {
				return res.ok({ scenario: { type: 'already_accepted' as const } });
			}

			if (invitation.status === 'canceled' || invitation.status === 'rejected') {
				return res.ok({ scenario: { type: 'cancelled' as const } });
			}

			const existingUser = await db
				.selectFrom(TABLES.User)
				.where(sql`lower(${sql.ref('email')})`, '=', invitation.email.toLowerCase())
				.select('id')
				.executeTakeFirst();

			return res.ok({
				scenario: {
					type: 'needs_login' as const,
					accountExists: Boolean(existingUser),
					invitation: inviteDetails,
				},
			});
		}

		if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
			return res.ok({
				scenario: {
					type: 'wrong_account' as const,
					loggedInEmail: user.email,
					inviteEmail: invitation.email,
					invitation: inviteDetails,
				},
			});
		}

		const existingMember = await db
			.selectFrom(TABLES.Member)
			.where('userId', '=', user.id)
			.where('organizationId', '=', invitation.organizationId)
			.select('id')
			.executeTakeFirst();

		if (existingMember) {
			return res.ok({ scenario: alreadyMember });
		}

		if (invitation.status !== 'pending') {
			if (invitation.status === 'accepted') {
				return res.ok({ scenario: { type: 'already_accepted' as const } });
			}

			return res.ok({ scenario: { type: 'cancelled' as const } });
		}

		try {
			await auth.api.acceptInvitation({
				body: { invitationId: invitation.id },
				headers: request.headers,
			});
		} catch {
			const memberAfterAccept = await db
				.selectFrom(TABLES.Member)
				.where('userId', '=', user.id)
				.where('organizationId', '=', invitation.organizationId)
				.select('id')
				.executeTakeFirst();

			if (!memberAfterAccept) {
				return res.ok({ scenario: { type: 'invalid' as const } });
			}
		}

		return res.ok({ scenario: alreadyMember });
	},
	{ query: reqDTO, response: res(resDTO) },
);
