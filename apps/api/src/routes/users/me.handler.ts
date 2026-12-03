import { type UserSchema, UserWithOrganization } from '@schemas';
import { Elysia } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import { Organizations } from '~db/services';

const resDTO = UserWithOrganization;

const { guard, plugin } = userPlugin;
export const meHandler = new Elysia().use(plugin).get(
	'/me',
	async ({ user, userId, session, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId || !(await Organizations.existsMember({ userId, organizationId }))) {
			return res.ok({
				...(user as UserSchema),
				organization: undefined,
			});
		}

		const organization = await db
			.selectFrom(TABLES.Organization)
			.selectAll()
			.where('id', '=', organizationId)
			.executeTakeFirst();

		return res.ok({
			...(user as UserSchema),
			organization,
		});
	},
	{ ...guard, response: res(resDTO) },
);
