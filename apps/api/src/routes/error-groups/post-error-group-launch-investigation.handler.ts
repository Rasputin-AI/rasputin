import { Elysia, t } from 'elysia';
import { runLaunchInvestigation } from '@/lib/investigation-actions';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

const reqDTO = t.Object({
	errorGroupId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const postErrorGroupLaunchInvestigationHandler = new Elysia().use(plugin).post(
	'/:errorGroupId/launchInvestigation',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { errorGroupId } = params;

		const group = await db
			.selectFrom(TABLES.ErrorGroup)
			.select('id')
			.where('id', '=', errorGroupId)
			.where('organization_id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		if (!group) {
			return res.notFound('Error not found.');
		}

		logger.info('Launching investigation for error group', contextId, { errorGroupId });

		const { result, message } = await runLaunchInvestigation(errorGroupId, contextId);

		if (result.action === 'skipped') {
			if (result.reason === 'not_found') return res.notFound(message);
			if (result.reason === 'github_unavailable' || result.reason === 'sandbox_unavailable')
				return res.unavailable(message);
			if (result.reason === 'insufficient_usage')
				return res.paymentRequired({ message, code: result.reason });
			return res.badRequest(message);
		}

		return res.ok({
			success: true,
		});
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
