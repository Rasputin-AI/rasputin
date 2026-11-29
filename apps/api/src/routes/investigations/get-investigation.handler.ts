import { InvestigationDetailSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { buildInvestigationDetail } from './lib';

const reqDTO = t.Object({
	investigationId: t.String(),
});

const resDTO = InvestigationDetailSchema;

const { guard, plugin } = userPlugin;
export const getInvestigationHandler = new Elysia().use(plugin).get(
	'/:investigationId',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { investigationId } = params;

		logger.info('Fetching investigation', contextId, { investigationId });

		const investigation = await db
			.selectFrom(TABLES.Investigation)
			.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
			.select([
				'investigations.id',
				'investigations.project_id',
				'investigations.error_group_id',
				'investigations.status',
				'investigations.confidence',
				'investigations.remediation_type',
				'investigations.fix_pr_number',
				'investigations.fix_pr_revision_id',
				'error_groups.headline',
				'error_groups.resolution_state',
			])
			.where('investigations.id', '=', investigationId)
			.where('investigations.organization_id', '=', session.activeOrganizationId)
			.executeTakeFirstOrThrow();

		const detail = await buildInvestigationDetail(investigation, contextId);

		logger.info('Investigation fetched', contextId, { investigation });

		return res.ok(detail);
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
