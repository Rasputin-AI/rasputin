import { Elysia, t } from 'elysia';
import { sql } from 'kysely';
import { auth } from '@/auth';
import { corePlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const reqDTO = t.Object({
	invitationId: t.String(),
	name: t.String({ minLength: 1 }),
	password: t.String({ minLength: 8 }),
});

const resDTO = t.Null();

export const signUpWithInvitationHandler = new Elysia().use(corePlugin).post(
	'/invitations/signUp',
	async ({ res, body, request }) => {
		const invitation = await db
			.selectFrom(TABLES.Invitation)
			.where('id', '=', body.invitationId)
			.selectAll()
			.executeTakeFirst();

		if (!invitation) return res.notFound('Invitation not found');
		if (invitation.expiresAt < new Date()) return res.badRequest('Invitation has expired');
		if (invitation.status !== 'pending') return res.badRequest('Invitation is no longer valid');

		const existingUser = await db
			.selectFrom(TABLES.User)
			.where(sql`lower(${sql.ref('email')})`, '=', invitation.email.toLowerCase())
			.select('id')
			.executeTakeFirst();

		if (existingUser) return res.badRequest('An account already exists for this email');

		await auth.api.signUpEmail({
			body: {
				email: invitation.email,
				password: body.password,
				name: body.name.trim(),
			},
			headers: request.headers,
		});

		return res.ok(null);
	},
	{ body: reqDTO, response: res(resDTO) },
);
