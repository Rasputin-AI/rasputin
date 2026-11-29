import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const resDTO = t.Object({
	completed: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const completeOrganizationOnboardingHandler = new Elysia().use(plugin).post(
	'/completeOnboarding',
	async ({ session, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) return res.badRequest('No organization selected');

		await db
			.updateTable(TABLES.Organization)
			.set({ onboarding_completed_at: new Date() })
			.where('id', '=', organizationId)
			.execute();

		return res.ok({ completed: true });
	},
	{ ...guard, response: res(resDTO) },
);
