import { type UserSchema, UserWithOrganization } from '@schemas';
import { Elysia } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const resDTO = UserWithOrganization;

const { guard, plugin } = userPlugin;
export const meHandler = new Elysia().use(plugin).get(
	'/me',
	async ({ user, session, res }) => {
		if (!session.activeOrganizationId) {
			return res.ok({
				...(user as UserSchema),
				organization: undefined,
			});
		}

		const organization = await db
			.selectFrom(TABLES.Organization)
			.selectAll()
			.where('id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		return res.ok({
			...(user as UserSchema),
			organization,
		});
	},
	{ ...guard, response: res(resDTO) },
);
