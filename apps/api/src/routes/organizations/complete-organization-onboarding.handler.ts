import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const resDTO = t.Object({
	completed: t.Boolean(),
});

const { guard, plugin } = organizationPlugin;
export const completeOrganizationOnboardingHandler = new Elysia().use(plugin).post(
	'/completeOnboarding',
	async ({ organizationId, res }) => {
		await db
			.updateTable(TABLES.Organization)
			.set({ onboarding_completed_at: new Date() })
			.where('id', '=', organizationId)
			.execute();

		return res.ok({ completed: true });
	},
	{ ...guard, response: res(resDTO) },
);
